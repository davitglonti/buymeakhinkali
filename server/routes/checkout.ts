import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query } from '../db';
import { getSessionUser, signWebhookPayload, verifyWebhookSignature } from '../auth';
import {
  checkoutSchema,
  membershipSubscribeSchema,
  parseYouTubeUrl,
  webhookSchema,
} from '../validation';
import {
  computeCreatorStats,
  formatGeorgianDate,
  matchAlertTier,
  parseAlertTiers,
  parseMembershipTiers,
  type CreatorRow,
} from '../ledger';
import { listCreatorGoals } from '../goals';
import { isAllowedGifUrl, parseBlockedWords, sanitizeDonationText } from '../moderation';
import { isClubOnlyGif, isProOnlyGif } from '../../src/data/gifLibrary';
import { checkMessageEmojiAccess } from '../../src/data/brandEmojiMeta';
import { getClubTierLevel } from '../../src/utils/clubTier';
import { getMessageMaxLength } from '../../src/utils/alertTiming';
import { emitCreatorEvent, emitDonationAlert } from '../events';
import { sendTelegramDonationNotice } from '../telegram';
import { rateLimit } from '../rateLimit';
import type { AppEnv } from '../types';

export const checkoutRoutes = new Hono<AppEnv>();
const receiptReadLimiter = rateLimit({ key: 'receipt-read', max: 60, windowMs: 15 * 60 * 1000 });

function generateReceiptCode(): string {
  return crypto.randomBytes(6).toString('base64url');
}

checkoutRoutes.post('/creators/:slug/checkout', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const body = await c.req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.suspended) {
    return c.json({ error: 'ეს გვერდი დროებით შეჩერებულია' }, 403);
  }

  const sessionUser = await getSessionUser(c).catch(() => null);
  const isAnonymous = Boolean(parsed.data.isAnonymous);

  const supportId = crypto.randomUUID();
  const providerTxId = `bmak_${crypto.randomBytes(8).toString('hex')}`;
  const customWords = parseBlockedWords(creator.blocked_words);

  let resolvedName = (parsed.data.supporterName || '').trim();
  if (isAnonymous) {
    resolvedName = 'ანონიმური';
  } else if (!resolvedName && sessionUser) {
    if (sessionUser.creatorId) {
      const ownCreator = await query<{ name: string }>(
        'SELECT name FROM creators WHERE id = $1',
        [sessionUser.creatorId]
      );
      resolvedName =
        ownCreator.rows[0]?.name?.trim() ||
        sessionUser.slug ||
        sessionUser.email.split('@')[0];
    } else {
      resolvedName = sessionUser.slug || sessionUser.email.split('@')[0];
    }
  }

  const sanitizedName = sanitizeDonationText(resolvedName || 'ანონიმური', {
    profanityFilterEnabled: creator.profanity_filter_enabled !== false,
    customBlockedWords: customWords,
    blockLinks: creator.block_links_in_messages !== false,
    collapseSpam: true,
  });
  const sanitizedMsg = sanitizeDonationText(parsed.data.message || 'მხარდაჭერა ავტორს!', {
    profanityFilterEnabled: creator.profanity_filter_enabled !== false,
    customBlockedWords: customWords,
    blockLinks: creator.block_links_in_messages !== false,
    collapseSpam: true,
  });
  const supporterName = isAnonymous ? 'ანონიმური' : sanitizedName.text || 'ანონიმური';
  const message = sanitizedMsg.text || 'მხარდაჭერა ავტორს!';
  const tierLabel = parsed.data.tierLabel || '';
  const unitPrice = creator.khinkali_price;
  const amountGel = parsed.data.khinkaliCount * unitPrice;
  const minDonationGel = Math.max(1, creator.min_donation_gel ?? 1);
  if (amountGel < minDonationGel) {
    return c.json(
      { error: `მინიმალური დონაციაა ${minDonationGel} ₾` },
      400
    );
  }

  // Validate optional GIF against allowlist and creator setting
  const gifUrl = parsed.data.gifUrl || '';
  const gifCheck = isAllowedGifUrl(gifUrl, creator.allow_external_gifs !== false);
  if (!gifCheck.ok) {
    return c.json({ error: gifCheck.error || 'არასწორი GIF ბმული' }, 400);
  }

  // Always resolve supporter's active club tier strictly for THIS creator when logged in
  let supporterClubLevel: 'bronze' | 'silver' | 'gold' | null = null;
  if (sessionUser?.email) {
    const memRes = await query<{
      tier_id: string;
      tier_title: string;
      monthly_gel: number;
    }>(
      `SELECT tier_id, tier_title, monthly_gel
       FROM memberships
       WHERE creator_id = $1 AND status = 'active' AND LOWER(member_email) = LOWER($2)
       ORDER BY monthly_gel DESC, created_at DESC
       LIMIT 1`,
      [creator.id, sessionUser.email]
    );
    const mem = memRes.rows[0];
    if (mem) {
      supporterClubLevel =
        getClubTierLevel({
          tierId: mem.tier_id,
          tierTitle: mem.tier_title,
          monthlyGel: mem.monthly_gel,
          isClubMember: true,
        }) || 'bronze';
    }
  }

  const maxMessageLen = getMessageMaxLength(supporterClubLevel);
  if (message.length > maxMessageLen) {
    return c.json(
      {
        error: `შეტყობინების მაქსიმალური სიგრძეა ${maxMessageLen} სიმბოლო (კლუბის წევრისთვის 260, VIP-ისთვის 400).`,
      },
      403
    );
  }

  if (isProOnlyGif(gifUrl) && supporterClubLevel !== 'gold') {
    return c.json(
      { error: 'ეს PRO GIF ხელმისაწვდომია მხოლოდ ამ ავტორის VIP გამომწერებისთვის' },
      403
    );
  }
  if (isClubOnlyGif(gifUrl) && !supporterClubLevel) {
    return c.json(
      { error: 'ეს სტიკერი ხელმისაწვდომია მხოლოდ ამ ავტორის ხინკლის კლუბის წევრებისთვის' },
      403
    );
  }

  const emojiAccess = checkMessageEmojiAccess(message, supporterClubLevel);
  if (!emojiAccess.ok) {
    return c.json({ error: emojiAccess.error }, 403);
  }

  // Validate optional YouTube Media Share link
  let ytVideoId = '';
  let ytUrl = '';
  let ytStartSeconds = 0;
  if (parsed.data.youtubeUrl) {
    if (creator.media_share_enabled === false) {
      return c.json({ error: 'ამ ავტორს ვიდეოს გაშვება გამორთული აქვს' }, 400);
    }
    const minGel = creator.media_min_gel ?? 5;
    if (amountGel < minGel) {
      return c.json(
        { error: `YouTube ვიდეოსთვის მინიმალური თანხაა ${minGel} ₾` },
        400
      );
    }
    const yt = parseYouTubeUrl(parsed.data.youtubeUrl);
    if (!yt) {
      return c.json({ error: 'მიუთითეთ სწორი YouTube ბმული (youtube.com ან youtu.be)' }, 400);
    }
    ytVideoId = yt.videoId;
    ytUrl = yt.canonicalUrl;
    ytStartSeconds = yt.startSeconds;
  }

  const receiptCode = generateReceiptCode();

  await query(
    `INSERT INTO supports (
       id, creator_id, supporter_name, khinkali_count, unit_price_gel, amount_gel,
       message, tier_label, gif_url, youtube_video_id, youtube_url, youtube_start_seconds,
       is_club_member, payment_status, provider_tx_id, supporter_user_id, receipt_code
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending', $14, $15, $16)`,
    [
      supportId,
      creator.id,
      supporterName,
      parsed.data.khinkaliCount,
      unitPrice,
      amountGel,
      message,
      tierLabel,
      gifUrl,
      ytVideoId,
      ytUrl,
      ytStartSeconds,
      !isAnonymous && Boolean(supporterClubLevel),
      providerTxId,
      sessionUser?.id ?? null,
      receiptCode,
    ]
  );

  const webhookPayloadObj = {
    supportId,
    providerTxId,
    status: parsed.data.simulateOutcome,
  };
  const rawPayload = JSON.stringify(webhookPayloadObj);
  const webhookSignature = signWebhookPayload(rawPayload);

  return c.json(
    {
      supportId,
      receiptCode,
      providerTxId,
      khinkaliCount: parsed.data.khinkaliCount,
      amountGel,
      supporterName,
      tierLabel,
      creatorName: creator.name,
      creatorSlug: creator.slug,
      sandboxWebhook: {
        payload: webhookPayloadObj,
        signature: webhookSignature,
      },
    },
    201
  );
});

checkoutRoutes.post('/webhooks/payment', async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header('x-webhook-signature');

  if (!verifyWebhookSignature(rawBody, signature)) {
    return c.json({ error: 'არასწორი webhook ხელმოწერა' }, 401);
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'არასწორი JSON' }, 400);
  }

  const parsed = webhookSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: 'არასწორი webhook payload' }, 400);
  }

  const { supportId, providerTxId, status } = parsed.data;

  const res = await query<{
    id: string;
    creator_id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    gif_url: string;
    youtube_video_id: string;
    youtube_url: string;
    youtube_start_seconds: number;
    is_club_member: boolean;
    supporter_user_id: string | null;
    payment_status: string;
    receipt_code: string | null;
  }>(
    `UPDATE supports
     SET payment_status = $1,
         paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END
     WHERE id = $2 AND provider_tx_id = $3 AND payment_status = 'pending'
     RETURNING id, creator_id, supporter_name, khinkali_count, amount_gel, message, tier_label,
               gif_url, youtube_video_id, youtube_url, youtube_start_seconds,
               is_club_member, supporter_user_id, payment_status, receipt_code`,
    [status, supportId, providerTxId]
  );

  if (res.rows.length === 0) {
    const existing = await query<{
      id: string;
      supporter_name: string;
      khinkali_count: number;
      amount_gel: number;
      payment_status: string;
    }>(
      'SELECT id, supporter_name, khinkali_count, amount_gel, payment_status FROM supports WHERE id = $1',
      [supportId]
    );
    if (existing.rows.length === 0) {
      return c.json({ error: 'მხარდაჭერა ვერ მოიძებნა' }, 404);
    }
    return c.json({ ok: true, idempotent: true, support: existing.rows[0] });
  }

  const row = res.rows[0];
  let unlockedReward: { title: string; url: string } | null = null;

  if (row.payment_status === 'paid') {
    const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE id = $1', [
      row.creator_id,
    ]);
    const creator = creatorRes.rows[0];
    if (creator) {
      const stats = await computeCreatorStats(creator);

      let clubTier: 'bronze' | 'silver' | 'gold' | null = null;
      if (row.is_club_member && row.supporter_user_id && row.supporter_name !== 'ანონიმური') {
        const memRes = await query<{
          tier_id: string;
          tier_title: string;
          monthly_gel: number;
        }>(
          `SELECT m.tier_id, m.tier_title, m.monthly_gel
           FROM memberships m
           JOIN users u ON LOWER(u.email) = LOWER(m.member_email)
           WHERE m.creator_id = $1 AND m.status = 'active' AND u.id = $2
           ORDER BY m.monthly_gel DESC, m.created_at DESC
           LIMIT 1`,
          [creator.id, row.supporter_user_id]
        );
        const mem = memRes.rows[0];
        if (mem) {
          clubTier =
            getClubTierLevel({
              tierId: mem.tier_id,
              tierTitle: mem.tier_title,
              monthlyGel: mem.monthly_gel,
              isClubMember: true,
            }) || 'bronze';
        }
      }

      const isVip =
        clubTier === 'gold' ||
        (row.tier_label || '').toLowerCase().includes('თამად') ||
        (row.tier_label || '').toLowerCase().includes('tamada') ||
        row.amount_gel >= 250;

      const activeGoals = await listCreatorGoals(creator.id, { includeInactive: false });
      const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
      const alertTier = matchAlertTier(parseAlertTiers(creator.alert_tiers), row.amount_gel);

      // 1. Live SSE Alert to OBS Overlay & Goal Bar (or hold in moderation queue)
      if (creator.alert_moderation_enabled) {
        await query(`UPDATE supports SET alert_status = 'pending' WHERE id = $1`, [row.id]);
        // Still update live Goal Bar silently without showing unapproved message/alert
        if (activeGoals.length > 0) {
          emitCreatorEvent(creator.slug, {
            type: 'goals_updated',
            goals: activeGoals,
            timestamp: new Date().toISOString(),
          });
        }
      } else {
        emitDonationAlert(creator.slug, {
          type: 'donation',
          id: row.id,
          supporterName: row.supporter_name,
          khinkaliCount: row.khinkali_count,
          amountGel: row.amount_gel,
          message: row.message,
          tierLabel: row.tier_label || undefined,
          gifUrl: row.gif_url || undefined,
          alertTier,
          clubTier,
          weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
          weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
          khinkaliPrice: creator.khinkali_price,
          goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
          goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
          goals: activeGoals,
          ttsEnabled: isVip ? true : creator.tts_enabled !== false,
          isVip,
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Instant Telegram notification (fire-and-forget)
      if (creator.telegram_chat_id) {
        void sendTelegramDonationNotice({
          chatId: creator.telegram_chat_id,
          creatorName: creator.name,
          supporterName: isVip ? `👑 VIP თამადა: ${row.supporter_name}` : row.supporter_name,
          khinkaliCount: row.khinkali_count,
          amountGel: row.amount_gel,
          message: row.message,
          tierLabel: row.tier_label || undefined,
        });
      }

      // 3. Digital Reward unlock when threshold is met (always unlocked for VIP)
      const minCount = creator.reward_min_khinkali ?? 3;
      if (creator.reward_title && creator.reward_url && (isVip || row.khinkali_count >= minCount)) {
        unlockedReward = {
          title: creator.reward_title,
          url: creator.reward_url,
        };
      }

      // 4. Media Share queue entry (strictly respect media_auto_approve to prevent DMCA/copyright strikes)
      if (row.youtube_video_id) {
        const mediaId = crypto.randomUUID();
        const minGel = Math.max(1, creator.media_min_gel ?? 5);
        const baseSeconds = creator.media_max_seconds ?? 30;
        const durationMultiplier =
          row.amount_gel >= minGel * 4 ? 4 : row.amount_gel >= minGel * 2 ? 2 : 1;
        const durationSeconds = isVip ? 300 : Math.min(300, baseSeconds * durationMultiplier);
        const autoApprove = Boolean(creator.media_auto_approve);

        if (autoApprove) {
          await query(
            `UPDATE media_queue SET status = 'played' WHERE creator_id = $1 AND status = 'playing'`,
            [creator.id]
          );
        }

        await query(
          `INSERT INTO media_queue (
             id, creator_id, support_id, supporter_name, amount_gel,
             youtube_video_id, youtube_url, start_seconds, duration_seconds, message, status
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            mediaId,
            creator.id,
            row.id,
            row.supporter_name,
            row.amount_gel,
            row.youtube_video_id,
            row.youtube_url,
            row.youtube_start_seconds || 0,
            durationSeconds,
            row.message,
            autoApprove ? 'playing' : 'pending',
          ]
        );

        if (autoApprove) {
          emitCreatorEvent(creator.slug, {
            type: 'media_play',
            id: mediaId,
            supporterName: row.supporter_name,
            amountGel: row.amount_gel,
            youtubeVideoId: row.youtube_video_id,
            startSeconds: row.youtube_start_seconds || 0,
            durationSeconds,
            message: row.message,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }
  }

  return c.json({
    ok: true,
    support: {
      id: row.id,
      receiptCode: row.receipt_code || '',
      name: row.supporter_name,
      count: row.khinkali_count,
      total: row.amount_gel,
      status: row.payment_status,
    },
    unlockedReward,
  });
});

// Monthly "Khinkali Club" Membership Subscription
checkoutRoutes.post('/creators/:slug/memberships/subscribe', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const body = await c.req.json().catch(() => null);
  const parsed = membershipSubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.suspended) {
    return c.json({ error: 'ეს გვერდი დროებით შეჩერებულია' }, 403);
  }
  if (creator.membership_enabled === false) {
    return c.json({ error: 'ამ ავტორს ხინკლის კლუბი გამორთული აქვს' }, 400);
  }

  const tiers = parseMembershipTiers(creator.membership_tiers);
  const tier = tiers.find((t) => t.id === parsed.data.tierId);
  if (!tier) {
    return c.json({ error: 'არჩეული კლუბის პაკეტი ვერ მოიძებნა' }, 400);
  }

  const sessionUser = await getSessionUser(c);
  if (!sessionUser) {
    return c.json(
      { error: 'კლუბში გასაწევრიანებლად გთხოვთ გაიაროთ ავტორიზაცია' },
      401
    );
  }

  let memberName = parsed.data.memberName.trim();
  const memberEmail = sessionUser.email.toLowerCase();

  if (!memberName) {
    if (sessionUser.creatorId) {
      const ownCreator = await query<{ name: string }>(
        'SELECT name FROM creators WHERE id = $1',
        [sessionUser.creatorId]
      );
      memberName = ownCreator.rows[0]?.name?.trim() || sessionUser.slug || sessionUser.email.split('@')[0];
    } else {
      memberName = sessionUser.slug || sessionUser.email.split('@')[0];
    }
  }

  const existingMemRes = await query<{
    id: string;
    tier_id: string;
    tier_title: string;
    monthly_gel: number;
  }>(
    `SELECT id, tier_id, tier_title, monthly_gel
     FROM memberships
     WHERE creator_id = $1 AND status = 'active' AND LOWER(member_email) = LOWER($2)
     ORDER BY monthly_gel DESC, created_at DESC
     LIMIT 1`,
    [creator.id, memberEmail]
  );
  const existingMem = existingMemRes.rows[0];
  let upgraded = false;
  let membershipId: string;

  if (existingMem) {
    if (tier.id === existingMem.tier_id || tier.monthlyGel <= existingMem.monthly_gel) {
      return c.json(
        {
          error: `უკვე ხარ „${existingMem.tier_title}“ დონის აქტიური წევრი. შეგიძლია მხოლოდ უფრო მაღალ დონეზე გადასვლა.`,
        },
        409
      );
    }
    // Upgrade existing active membership atomically in place
    membershipId = existingMem.id;
    upgraded = true;
    await query(
      `UPDATE memberships
       SET tier_id = $1,
           tier_title = $2,
           monthly_gel = $3,
           member_name = $4
       WHERE id = $5`,
      [tier.id, tier.title, tier.monthlyGel, memberName, existingMem.id]
    );
  } else {
    membershipId = crypto.randomUUID();
    await query(
      `INSERT INTO memberships (id, creator_id, member_name, member_email, tier_id, tier_title, monthly_gel, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
      [
        membershipId,
        creator.id,
        memberName,
        memberEmail,
        tier.id,
        tier.title,
        tier.monthlyGel,
      ]
    );
  }

  const supportId = crypto.randomUUID();
  const receiptCode = generateReceiptCode();
  const providerTxId = `club_${crypto.randomBytes(8).toString('hex')}`;
  const khinkaliEquivalent = Math.max(1, Math.round(tier.monthlyGel / creator.khinkali_price));
  const tierLabel = upgraded
    ? `👑 ${tier.title} — Upgrade (${tier.monthlyGel} ₾/თვე)`
    : `👑 ${tier.title} (${tier.monthlyGel} ₾/თვე)`;
  const message =
    parsed.data.message ||
    (upgraded
      ? `გადავიდა უფრო მაღალ დონეზე — ${tier.title}!`
      : `შემოუერთდა ხინკლის კლუბს — ${tier.title}!`);

  await query(
    `INSERT INTO supports (
       id, creator_id, supporter_name, khinkali_count, unit_price_gel, amount_gel,
       message, tier_label, is_club_member, payment_status, provider_tx_id, supporter_user_id, receipt_code, paid_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, 'paid', $9, $10, $11, NOW())`,
    [
      supportId,
      creator.id,
      memberName,
      khinkaliEquivalent,
      creator.khinkali_price,
      tier.monthlyGel,
      message,
      tierLabel,
      providerTxId,
      sessionUser?.id ?? null,
      receiptCode,
    ]
  );

  const stats = await computeCreatorStats(creator);
  const activeGoals = await listCreatorGoals(creator.id, { includeInactive: false });
  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
  const clubTierLevel = getClubTierLevel({
    tierId: tier.id,
    tierTitle: tier.title,
    monthlyGel: tier.monthlyGel,
    isClubMember: true,
  });
  emitDonationAlert(creator.slug, {
    type: 'donation',
    id: supportId,
    supporterName: memberName,
    khinkaliCount: khinkaliEquivalent,
    amountGel: tier.monthlyGel,
    message,
    tierLabel,
    clubTier: clubTierLevel,
    weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
    weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
    khinkaliPrice: creator.khinkali_price,
    goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
    goals: activeGoals,
    ttsEnabled: creator.tts_enabled !== false,
    timestamp: new Date().toISOString(),
  });

  if (creator.telegram_chat_id) {
    void sendTelegramDonationNotice({
      chatId: creator.telegram_chat_id,
      creatorName: creator.name,
      supporterName: parsed.data.memberName,
      khinkaliCount: khinkaliEquivalent,
      amountGel: tier.monthlyGel,
      message,
      tierLabel,
    });
  }

  let unlockedReward: { title: string; url: string } | null = null;
  if (creator.reward_title && creator.reward_url) {
    unlockedReward = { title: creator.reward_title, url: creator.reward_url };
  }

  return c.json(
    {
      ok: true,
      membershipId,
      receiptCode,
      tierTitle: tier.title,
      tierLabel,
      monthlyGel: tier.monthlyGel,
      khinkaliEquivalent,
      unlockedReward,
    },
    201
  );
});

// Public shareable receipt / gift card for a single paid support
checkoutRoutes.get('/receipts/:code', receiptReadLimiter, async (c) => {
  const code = (c.req.param('code') || '').trim();
  if (!code || !/^[A-Za-z0-9_-]{6,32}$/.test(code)) {
    return c.json({ error: 'ქვითარი ვერ მოიძებნა' }, 404);
  }

  const res = await query<{
    receipt_code: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    tier_label: string;
    message: string;
    is_club_member: boolean;
    paid_at: string;
    creator_name: string;
    creator_slug: string;
    creator_avatar_url: string | null;
    creator_verified: boolean;
    reward_title: string;
    reward_url: string;
    reward_min_khinkali: number;
  }>(
    `SELECT s.receipt_code,
            s.supporter_name,
            s.khinkali_count,
            s.amount_gel,
            s.tier_label,
            s.message,
            s.is_club_member,
            COALESCE(s.paid_at, s.created_at) AS paid_at,
            cr.name AS creator_name,
            cr.slug AS creator_slug,
            cr.avatar_url AS creator_avatar_url,
            cr.verified AS creator_verified,
            cr.reward_title,
            cr.reward_url,
            cr.reward_min_khinkali
     FROM supports s
     JOIN creators cr ON cr.id = s.creator_id
     WHERE s.receipt_code = $1 AND s.payment_status = 'paid'
     LIMIT 1`,
    [code]
  );

  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'ქვითარი ვერ მოიძებნა' }, 404);
  }

  const unlockedReward =
    row.reward_title &&
    row.reward_url &&
    (row.is_club_member || row.khinkali_count >= (row.reward_min_khinkali || 1))
      ? { title: row.reward_title, url: row.reward_url }
      : null;

  return c.json({
    receipt: {
      receiptCode: row.receipt_code,
      supporterName: row.supporter_name === 'ანონიმური' ? 'მეგობარო' : row.supporter_name,
      khinkaliCount: row.khinkali_count,
      amountGel: row.amount_gel,
      tierLabel: row.tier_label || '',
      message: row.message || '',
      isClubMember: Boolean(row.is_club_member),
      date: formatGeorgianDate(row.paid_at),
      createdAt: row.paid_at,
      creatorName: row.creator_name,
      creatorShortName: row.creator_name.split(' ')[0] || row.creator_name,
      creatorSlug: row.creator_slug,
      creatorAvatarUrl: row.creator_avatar_url,
      creatorVerified: Boolean(row.creator_verified),
      unlockedReward,
    },
  });
});
