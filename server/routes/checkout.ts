import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query } from '../db';
import { getSessionUser, signWebhookPayload } from '../auth';
import { checkoutSchema, parseYouTubeUrl } from '../validation';
import type { CreatorRow } from '../ledger';
import { isAllowedGifUrl, parseBlockedWords, sanitizeDonationText } from '../moderation';
import { isClubOnlyGif, isProOnlyGif } from '../../src/data/gifLibrary';
import { checkMessageEmojiAccess } from '../../src/data/brandEmojiMeta';
import { getClubTierLevel } from '../../src/utils/clubTier';
import { getMessageMaxLength } from '../../src/utils/alertTiming';
import type { AppEnv } from '../types';
import { webhookRoutes } from './checkout/webhook';
import { membershipCheckoutRoutes } from './checkout/memberships';
import { generateReceiptCode, receiptRoutes } from './checkout/receipts';

export const checkoutRoutes = new Hono<AppEnv>();

checkoutRoutes.route('/', webhookRoutes);
checkoutRoutes.route('/', membershipCheckoutRoutes);
checkoutRoutes.route('/', receiptRoutes);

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
