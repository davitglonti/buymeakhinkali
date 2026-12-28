import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query, withTransaction } from '../db';
import { hashPassword, requireAuth, verifyPassword } from '../auth';
import {
  computeCreatorStats,
  computeTopDonors,
  formatGeorgianDate,
  getPlatformSettings,
  matchAlertTier,
  parseAlertTiers,
  serializeCreator,
  type CreatorRow,
} from '../ledger';
import {
  alertTiersUpdateSchema,
  bankDetailsSchema,
  extrasUpdateSchema,
  goalCreateSchema,
  goalUpdateSchema,
  mediaSettingsSchema,
  membershipSettingsSchema,
  moderationSettingsSchema,
  normalizeSlug,
  passwordChangeSchema,
  profileUpdateSchema,
  replySchema,
  RESERVED_SLUGS,
  settingsUpdateSchema,
} from '../validation';
import {
  emitGoalsUpdated,
  listCreatorGoals,
  syncLegacyGoalFields,
  type GoalRow,
} from '../goals';
import { emitCreatorEvent, emitDonationAlert } from '../events';
import { sendTelegramDonationNotice } from '../telegram';
import type { AppEnv } from '../types';

export const meRoutes = new Hono<AppEnv>();

meRoutes.use('*', requireAuth);

async function getCreatorForUser(userId: string): Promise<CreatorRow | null> {
  const res = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [userId]);
  return res.rows[0] ?? null;
}

meRoutes.get('/dashboard', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'ავტორის პროფილი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(creator);

  const supportsRes = await query<{
    id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    creator_reply: string;
    created_at: string;
  }>(
    `SELECT id, supporter_name, khinkali_count, amount_gel, message, tier_label, creator_reply, created_at
     FROM supports
     WHERE creator_id = $1 AND payment_status = 'paid'
     ORDER BY paid_at DESC NULLS LAST, created_at DESC
     LIMIT 30`,
    [creator.id]
  );

  const payoutsRes = await query<{
    id: string;
    amount_gel: number;
    account_label: string;
    status: 'pending' | 'approved' | 'paid' | 'rejected';
    created_at: string;
  }>(
    `SELECT id, amount_gel, account_label, status, created_at
     FROM payouts
     WHERE creator_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [creator.id]
  );

  const topDonors = await computeTopDonors(creator.id, { includeHidden: true, limit: 5 });

  const membersRes = await query<{
    id: string;
    member_name: string;
    member_email: string;
    tier_title: string;
    monthly_gel: number;
    status: 'active' | 'cancelled';
    created_at: string;
  }>(
    `SELECT id, member_name, member_email, tier_title, monthly_gel, status, created_at
     FROM memberships
     WHERE creator_id = $1
     ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, created_at DESC
     LIMIT 50`,
    [creator.id]
  );

  const activeMembers = membersRes.rows.filter((m) => m.status === 'active');
  const monthlyRecurringGel = activeMembers.reduce((sum, m) => sum + m.monthly_gel, 0);

  return c.json({
    creator: serializeCreator(creator, stats, { includePrivate: true }),
    stats: {
      ...stats,
      activeMembersCount: activeMembers.length,
      monthlyRecurringGel,
    },
    members: membersRes.rows.map((m) => ({
      id: m.id,
      name: m.member_name,
      email: m.member_email,
      tierTitle: m.tier_title,
      monthlyGel: m.monthly_gel,
      status: m.status,
      date: formatGeorgianDate(m.created_at, true),
    })),
    supporters: supportsRes.rows.map((s) => ({
      id: s.id,
      name: s.supporter_name,
      count: s.khinkali_count,
      amountGel: s.amount_gel,
      message: s.message,
      tierLabel: s.tier_label || '',
      creatorReply: s.creator_reply || '',
      status: 'გადახდილი' as const,
      createdAt: s.created_at,
    })),
    topDonors,
    payouts: payoutsRes.rows.map((p) => ({
      id: p.id,
      date: formatGeorgianDate(p.created_at, true),
      amount: p.amount_gel,
      account: p.account_label,
      status:
        p.status === 'paid' || p.status === 'approved'
          ? ('გადარიცხულია' as const)
          : p.status === 'rejected'
            ? ('უარყოფილია' as const)
            : ('მოლოდინში' as const),
    })),
  });
});

meRoutes.patch('/profile', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const shortTagline = parsed.data.tagline.split(',')[0]?.trim()
    ? parsed.data.tagline
    : parsed.data.tagline;

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET name = $1,
         tagline = $2,
         short_tagline = $3,
         about = $4,
         khinkali_price = $5,
         updated_at = NOW()
     WHERE user_id = $6
     RETURNING *`,
    [
      parsed.data.name,
      parsed.data.tagline,
      shortTagline,
      parsed.data.about,
      parsed.data.khinkaliPrice,
      user.id,
    ]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(updated);
  return c.json({ creator: serializeCreator(updated, stats) });
});

meRoutes.post('/avatar', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const form = await c.req.formData().catch(() => null);
  const file = form?.get('avatar');
  if (!(file instanceof File)) {
    return c.json({ error: 'ფაილი არ არის არჩეული' }, 400);
  }

  const allowedTypes: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  const ext = allowedTypes[file.type];
  if (!ext) {
    return c.json({ error: 'დაშვებულია მხოლოდ PNG, JPG, WEBP ან GIF' }, 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    return c.json({ error: 'ფაილის ზომა არ უნდა აღემატებოდეს 5 MB-ს' }, 400);
  }

  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${creator.slug}-${Date.now()}.${ext}`;
  const fullPath = path.join(uploadsDir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(fullPath, buffer);

  const avatarUrl = `/uploads/${filename}`;
  await query('UPDATE creators SET avatar_url = $1, updated_at = NOW() WHERE id = $2', [
    avatarUrl,
    creator.id,
  ]);

  return c.json({ avatarUrl });
});

meRoutes.patch('/bank', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = bankDetailsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი რეკვიზიტები' }, 400);
  }

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET account_holder = $1,
         iban = $2,
         updated_at = NOW()
     WHERE user_id = $3
     RETURNING *`,
    [parsed.data.accountHolder, parsed.data.iban.toUpperCase(), user.id]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  return c.json({
    accountHolder: updated.account_holder,
    iban: updated.iban,
  });
});

meRoutes.patch('/settings', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  const slug = normalizeSlug(parsed.data.slug);
  if (!slug || slug.length < 2 || RESERVED_SLUGS.has(slug)) {
    return c.json({ error: 'ეს პირადი ბმული მიუწვდომელია' }, 400);
  }

  const conflict = await query<{ id: string }>(
    'SELECT id FROM creators WHERE slug = $1 AND user_id <> $2',
    [slug, user.id]
  );
  if (conflict.rows.length > 0) {
    return c.json({ error: 'ეს პირადი ბმული უკვე დაკავებულია' }, 409);
  }

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET slug = $1,
         weekly_goal = $2,
         goal_unit = $3,
         social_instagram = $4,
         social_youtube = $5,
         social_tiktok = $6,
         updated_at = NOW()
     WHERE user_id = $7
     RETURNING *`,
    [
      slug,
      parsed.data.weeklyGoal,
      parsed.data.goalUnit || 'ხინკალი',
      parsed.data.socialInstagram,
      parsed.data.socialYoutube,
      parsed.data.socialTiktok,
      user.id,
    ]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(updated);
  return c.json({ creator: serializeCreator(updated, stats) });
});

meRoutes.post('/password', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = passwordChangeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const res = await query<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = $1',
    [user.id]
  );
  const row = res.rows[0];
  if (!row || !(await verifyPassword(parsed.data.currentPassword, row.password_hash))) {
    return c.json({ error: 'მიმდინარე პაროლი არასწორია' }, 400);
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [nextHash, user.id]);
  return c.json({ ok: true });
});

// Stream widgets, Custom Georgian menu tiers, Digital Rewards & Telegram settings
meRoutes.patch('/extras', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = extrasUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET goal_title = $1,
         tts_enabled = $2,
         custom_tiers = $3,
         reward_title = $4,
         reward_url = $5,
         reward_min_khinkali = $6,
         telegram_chat_id = $7,
         weekly_goal = COALESCE($9, weekly_goal),
         goal_unit = COALESCE($10, goal_unit),
         updated_at = NOW()
     WHERE user_id = $8
     RETURNING *`,
    [
      parsed.data.goalTitle,
      parsed.data.ttsEnabled,
      JSON.stringify(parsed.data.customTiers),
      parsed.data.rewardTitle,
      parsed.data.rewardUrl,
      parsed.data.rewardMinKhinkali,
      parsed.data.telegramChatId,
      user.id,
      parsed.data.weeklyGoal ?? null,
      parsed.data.goalUnit ?? null,
    ]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(updated);
  return c.json({ creator: serializeCreator(updated, stats, { includePrivate: true }) });
});

// Trigger a real live test alert over SSE (and Telegram if configured)
meRoutes.post('/overlay/test', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = (await c.req.json().catch(() => null)) as { amountGel?: number; gifUrl?: string } | null;
  const count = body?.amountGel && body.amountGel >= 1
    ? Math.max(1, Math.round(body.amountGel / Math.max(1, creator.khinkali_price)))
    : 5;
  const amountGel = body?.amountGel && body.amountGel >= 1
    ? Math.round(body.amountGel)
    : count * creator.khinkali_price;
  const alertTier = matchAlertTier(parseAlertTiers(creator.alert_tiers), amountGel);

  const stats = await computeCreatorStats(creator);
  const activeGoals = await listCreatorGoals(creator.id, { includeInactive: false });
  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
  emitDonationAlert(creator.slug, {
    type: 'donation',
    id: `test-${Date.now()}`,
    supporterName: 'გიო (ტესტი)',
    khinkaliCount: count,
    amountGel,
    message: 'მაგარი სტრიმია! ხინკალი ჩემგან!',
    gifUrl: typeof body?.gifUrl === 'string' && body.gifUrl ? body.gifUrl : 'preset:party',
    alertTier,
    weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
    weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
    khinkaliPrice: creator.khinkali_price,
    goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
    goals: activeGoals,
    ttsEnabled: creator.tts_enabled !== false,
    isTest: true,
    timestamp: new Date().toISOString(),
  });

  if (creator.telegram_chat_id) {
    void sendTelegramDonationNotice({
      chatId: creator.telegram_chat_id,
      creatorName: creator.name,
      supporterName: 'გიო (ტესტი)',
      khinkaliCount: 5,
      amountGel: 5 * creator.khinkali_price,
      message: 'სატესტო შეტყობინება BuyMeAKhinkali-დან!',
    });
  }

  return c.json({ ok: true });
});

// Public reply by creator to a supporter donation
meRoutes.post('/supports/:id/reply', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const supportId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'პასუხი ძალიან გრძელია' }, 400);
  }

  const res = await query<{ id: string; creator_reply: string }>(
    `UPDATE supports
     SET creator_reply = $1, replied_at = NOW()
     WHERE id = $2 AND creator_id = $3
     RETURNING id, creator_reply`,
    [parsed.data.reply, supportId, creator.id]
  );

  if (res.rows.length === 0) {
    return c.json({ error: 'მხარდაჭერა ვერ მოიძებნა' }, 404);
  }

  return c.json({ ok: true, id: res.rows[0].id, creatorReply: res.rows[0].creator_reply });
});

// --- Media Share (YouTube Stream Videos) ---

meRoutes.get('/media-queue', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const res = await query<{
    id: string;
    supporter_name: string;
    amount_gel: number;
    youtube_video_id: string;
    youtube_url: string;
    start_seconds: number;
    duration_seconds: number;
    message: string;
    status: 'pending' | 'playing' | 'played' | 'skipped';
    created_at: string;
  }>(
    `SELECT id, supporter_name, amount_gel, youtube_video_id, youtube_url,
            start_seconds, duration_seconds, message, status, created_at
     FROM media_queue
     WHERE creator_id = $1
     ORDER BY CASE
       WHEN status = 'playing' THEN 0
       WHEN status = 'pending' THEN 1
       ELSE 2
     END, created_at DESC
     LIMIT 30`,
    [creator.id]
  );

  return c.json({
    settings: {
      mediaShareEnabled: creator.media_share_enabled !== false,
      mediaMinGel: creator.media_min_gel ?? 5,
      mediaMaxSeconds: creator.media_max_seconds ?? 30,
      mediaAutoApprove: Boolean(creator.media_auto_approve),
    },
    items: res.rows.map((r) => ({
      id: r.id,
      supporterName: r.supporter_name,
      amountGel: r.amount_gel,
      youtubeVideoId: r.youtube_video_id,
      youtubeUrl: r.youtube_url,
      startSeconds: r.start_seconds,
      durationSeconds: r.duration_seconds,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
});

meRoutes.patch('/media-settings', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = mediaSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  await query(
    `UPDATE creators
     SET media_share_enabled = $1,
         media_min_gel = $2,
         media_max_seconds = $3,
         media_auto_approve = $4,
         updated_at = NOW()
     WHERE user_id = $5`,
    [
      parsed.data.mediaShareEnabled,
      parsed.data.mediaMinGel,
      parsed.data.mediaMaxSeconds,
      parsed.data.mediaAutoApprove,
      user.id,
    ]
  );

  return c.json({ ok: true, settings: parsed.data });
});

meRoutes.post('/media-queue/:id/play', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');

  // Mark previous playing items as played
  await query(
    `UPDATE media_queue SET status = 'played' WHERE creator_id = $1 AND status = 'playing'`,
    [creator.id]
  );

  const res = await query<{
    id: string;
    supporter_name: string;
    amount_gel: number;
    youtube_video_id: string;
    start_seconds: number;
    duration_seconds: number;
    message: string;
  }>(
    `UPDATE media_queue
     SET status = 'playing'
     WHERE id = $1 AND creator_id = $2
     RETURNING id, supporter_name, amount_gel, youtube_video_id, start_seconds, duration_seconds, message`,
    [id, creator.id]
  );

  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'ვიდეო ვერ მოიძებნა' }, 404);
  }

  emitCreatorEvent(creator.slug, {
    type: 'media_play',
    id: row.id,
    supporterName: row.supporter_name,
    amountGel: row.amount_gel,
    youtubeVideoId: row.youtube_video_id,
    startSeconds: row.start_seconds,
    durationSeconds: row.duration_seconds,
    message: row.message,
    timestamp: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

meRoutes.post('/media-queue/:id/skip', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');

  const res = await query<{ id: string; status: string }>(
    `UPDATE media_queue
     SET status = 'skipped'
     WHERE id = $1 AND creator_id = $2
     RETURNING id, status`,
    [id, creator.id]
  );

  if (res.rows.length === 0) {
    return c.json({ error: 'ვიდეო ვერ მოიძებნა' }, 404);
  }

  emitCreatorEvent(creator.slug, {
    type: 'media_skip',
    id,
    timestamp: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

meRoutes.post('/media-queue/skip-current', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  await query(
    `UPDATE media_queue SET status = 'skipped' WHERE creator_id = $1 AND status = 'playing'`,
    [creator.id]
  );

  emitCreatorEvent(creator.slug, {
    type: 'media_skip',
    timestamp: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

meRoutes.post('/media-queue/test', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const testId = `test-media-${Date.now()}`;
  const durationSeconds = Math.min(20, creator.media_max_seconds ?? 30);

  emitCreatorEvent(creator.slug, {
    type: 'media_play',
    id: testId,
    supporterName: 'გიო (ტესტი)',
    amountGel: creator.media_min_gel ?? 5,
    youtubeVideoId: 'jfKfPfyJRdk', // Lofi Girl live/safe music clip
    startSeconds: 0,
    durationSeconds,
    message: 'სატესტო YouTube ვიდეო სტრიმზე!',
    timestamp: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

// Transactional atomic payout request — prevents double withdrawals
meRoutes.post('/payouts', async (c) => {
  const user = c.get('user');

  const result = await withTransaction(async (tx) => {
    const creatorRes = await tx.query<CreatorRow>(
      'SELECT * FROM creators WHERE user_id = $1 FOR UPDATE',
      [user.id]
    );
    const creator = creatorRes.rows[0];
    if (!creator) {
      return { error: 'პროფილი ვერ მოიძებნა', status: 404 as const };
    }
    if (creator.suspended) {
      return {
        error: 'თქვენი გვერდი შეჩერებულია — თანხის გატანა დროებით დაბლოკილია',
        status: 403 as const,
      };
    }

    if (!creator.iban || creator.iban.trim().length < 10) {
      return { error: 'ჯერ მიუთითეთ საბანკო IBAN რეკვიზიტებში', status: 400 as const };
    }

    const stats = await computeCreatorStats(creator, tx);
    const settings = await getPlatformSettings(tx);
    if (stats.availableBalanceGel < settings.minPayoutGel) {
      return {
        error: `მინიმალური გასატანი თანხაა ${settings.minPayoutGel} ₾ (ბალანსი: ${stats.availableBalanceGel} ₾)`,
        status: 400 as const,
      };
    }

    const compactIban = creator.iban.replace(/\s+/g, '');
    const bankCode = compactIban.slice(4, 6).toUpperCase();
    const BANK_NAMES: Record<string, string> = {
      BG: 'BOG',
      TB: 'TBC',
      LB: 'Liberty',
      CR: 'Credo',
      BB: 'Basisbank',
      PC: 'ProCredit',
      TR: 'Tera',
      CD: 'Cartu',
      IS: 'Isbank',
      HB: 'Halyk',
    };
    const bankName = BANK_NAMES[bankCode] || (bankCode && /^[A-Z]{2}$/.test(bankCode) ? bankCode : 'IBAN');
    const last4 = compactIban.slice(-4) || '1234';
    const accountLabel = `${bankName} ···· ${last4}`;

    const payoutId = crypto.randomUUID();
    const insertRes = await tx.query<{
      id: string;
      amount_gel: number;
      account_label: string;
      status: string;
      created_at: string;
    }>(
      `INSERT INTO payouts (id, creator_id, author_name, amount_gel, account_label, iban_snapshot, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING id, amount_gel, account_label, status, created_at`,
      [payoutId, creator.id, creator.name, stats.availableBalanceGel, accountLabel, creator.iban]
    );

    const row = insertRes.rows[0];
    return {
      payout: {
        id: row.id,
        date: formatGeorgianDate(row.created_at, true),
        amount: row.amount_gel,
        account: row.account_label,
        status: 'მოლოდინში' as const,
      },
      status: 201 as const,
    };
  });

  if ('error' in result) {
    return c.json({ error: result.error }, result.status);
  }

  return c.json({ payout: result.payout }, 201);
});

meRoutes.patch('/membership-settings', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = membershipSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  await query(
    `UPDATE creators
     SET membership_enabled = $1,
         membership_tiers = $2,
         updated_at = NOW()
     WHERE user_id = $3`,
    [parsed.data.membershipEnabled, JSON.stringify(parsed.data.membershipTiers), user.id]
  );

  return c.json({ ok: true });
});

meRoutes.post('/memberships/:id/cancel', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  const res = await query(
    `UPDATE memberships SET status = 'cancelled', cancelled_at = NOW()
     WHERE id = $1 AND creator_id = $2 RETURNING id`,
    [id, creator.id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'წევრობა ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Multi-Goal Management (Kisa.ge style)
// ---------------------------------------------------------------------------

meRoutes.get('/goals', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});

meRoutes.post('/goals', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = goalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const existing = await listCreatorGoals(creator.id, { includeInactive: true });
  if (existing.length >= 20) {
    return c.json({ error: 'მაქსიმუმ 20 მიზნის შენახვა შეიძლება' }, 400);
  }
  const hasActivePrimary = existing.some((g) => g.isActive && g.isPrimary);
  const isPrimary = parsed.data.isPrimary === true || !hasActivePrimary;
  const id = crypto.randomUUID();

  await withTransaction(async (tx) => {
    if (isPrimary) {
      await tx.query('UPDATE goals SET is_primary = FALSE WHERE creator_id = $1', [creator.id]);
    }
    await tx.query(
      `INSERT INTO goals (
         id, creator_id, title, target_amount, unit, theme, starting_amount, is_primary, is_active, started_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, NOW())`,
      [
        id,
        creator.id,
        parsed.data.title,
        parsed.data.targetAmount,
        parsed.data.unit,
        parsed.data.theme,
        parsed.data.startingAmount,
        isPrimary,
      ]
    );
    await syncLegacyGoalFields(creator.id, tx);
  });

  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  const goal = goals.find((g) => g.id === id) ?? null;
  return c.json({ goal, goals }, 201);
});

meRoutes.patch('/goals/:id', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = goalUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const check = await query<GoalRow>('SELECT * FROM goals WHERE id = $1 AND creator_id = $2', [
    id,
    creator.id,
  ]);
  const existing = check.rows[0];
  if (!existing) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }

  const nextActive = parsed.data.isActive ?? existing.is_active;
  const nextPrimary =
    nextActive === false ? false : (parsed.data.isPrimary ?? existing.is_primary);
  const nextCompletedAt =
    nextActive === false
      ? existing.completed_at || new Date().toISOString()
      : null;

  await withTransaction(async (tx) => {
    if (nextPrimary) {
      await tx.query('UPDATE goals SET is_primary = FALSE WHERE creator_id = $1', [creator.id]);
    }
    await tx.query(
      `UPDATE goals
       SET title = $1,
           target_amount = $2,
           unit = $3,
           theme = $4,
           starting_amount = $5,
           is_primary = $6,
           is_active = $7,
           completed_at = $8,
           updated_at = NOW()
       WHERE id = $9 AND creator_id = $10`,
      [
        parsed.data.title ?? existing.title,
        parsed.data.targetAmount ?? existing.target_amount,
        parsed.data.unit ?? existing.unit,
        parsed.data.theme ?? existing.theme,
        parsed.data.startingAmount ?? existing.starting_amount,
        nextPrimary,
        nextActive,
        nextCompletedAt,
        id,
        creator.id,
      ]
    );
    await syncLegacyGoalFields(creator.id, tx);
  });

  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  const goal = goals.find((g) => g.id === id) ?? null;
  return c.json({ goal, goals });
});

meRoutes.post('/goals/:id/reset', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  const res = await query(
    `UPDATE goals
     SET starting_amount = 0,
         started_at = NOW(),
         is_active = TRUE,
         completed_at = NULL,
         updated_at = NOW()
     WHERE id = $1 AND creator_id = $2
     RETURNING id`,
    [id, creator.id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }
  await syncLegacyGoalFields(creator.id);
  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});

meRoutes.delete('/goals/:id', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  let deleted = false;
  await withTransaction(async (tx) => {
    const res = await tx.query('DELETE FROM goals WHERE id = $1 AND creator_id = $2 RETURNING id', [
      id,
      creator.id,
    ]);
    deleted = res.rows.length > 0;
    if (deleted) {
      await syncLegacyGoalFields(creator.id, tx);
    }
  });
  if (!deleted) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }
  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});

// ---------------------------------------------------------------------------
// Alert Tiers (Kisa.ge-style donation design ranges)
// ---------------------------------------------------------------------------

meRoutes.patch('/alert-tiers', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = alertTiersUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი დიაპაზონები' }, 400);
  }

  const normalized = parsed.data.alertTiers
    .map((t) => ({
      ...t,
      maxGel: t.maxGel !== null && t.maxGel < t.minGel ? t.minGel : t.maxGel,
    }))
    .sort((a, b) => a.minGel - b.minGel);

  await query(
    `UPDATE creators SET alert_tiers = $1, updated_at = NOW() WHERE id = $2`,
    [JSON.stringify(normalized), creator.id]
  );

  return c.json({ alertTiers: normalized });
});

// ---------------------------------------------------------------------------
// Individual Creator Analytics (Day / Week / Month)
// ---------------------------------------------------------------------------

meRoutes.get('/analytics', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const rawPeriod = (c.req.query('period') || 'week').toLowerCase();
  const period: 'day' | 'week' | 'month' =
    rawPeriod === 'day' || rawPeriod === 'month' ? rawPeriod : 'week';

  const now = new Date();
  let startMs: number;
  if (period === 'day') {
    startMs = now.getTime() - 24 * 60 * 60 * 1000;
  } else if (period === 'week') {
    startMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else {
    startMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }

  const [settings, supportsRes] = await Promise.all([
    getPlatformSettings(),
    query<{
      supporter_name: string;
      khinkali_count: number;
      amount_gel: number;
      tier_label: string;
      paid_ts: string;
    }>(
      `SELECT supporter_name, khinkali_count, amount_gel, tier_label,
              COALESCE(paid_at, created_at) AS paid_ts
       FROM supports
       WHERE creator_id = $1
         AND payment_status = 'paid'
         AND COALESCE(paid_at, created_at) >= $2
       ORDER BY COALESCE(paid_at, created_at) ASC`,
      [creator.id, new Date(startMs).toISOString()]
    ),
  ]);

  const rows = supportsRes.rows;
  const netFactor = 1 - settings.commissionPercent / 100;

  let grossGel = 0;
  let khinkaliCount = 0;
  const uniqueNames = new Set<string>();
  const dishMap = new Map<string, { label: string; count: number; totalGel: number }>();
  const donorMap = new Map<string, { name: string; totalGel: number; donations: number }>();

  const buckets: { key: string; label: string; amountGel: number; count: number }[] = [];
  const bucketIndex = new Map<string, number>();

  if (period === 'day') {
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 60 * 60 * 1000);
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}-${d.getUTCHours()}`;
      const localHour = (d.getUTCHours() + 4) % 24;
      bucketIndex.set(key, buckets.length);
      buckets.push({
        key,
        label: `${String(localHour).padStart(2, '0')}:00`,
        amountGel: 0,
        count: 0,
      });
    }
  } else {
    const days = period === 'week' ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
      const label = `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      bucketIndex.set(key, buckets.length);
      buckets.push({ key, label, amountGel: 0, count: 0 });
    }
  }

  for (const r of rows) {
    const amt = Number(r.amount_gel) || 0;
    const cnt = Number(r.khinkali_count) || 0;
    grossGel += amt;
    khinkaliCount += cnt;

    const cleanName = (r.supporter_name || 'ანონიმური').trim();
    uniqueNames.add(cleanName.toLowerCase());

    const rawLabel = (r.tier_label || '')
      .trim()
      .replace(/^\d+\s*[×x]\s*/i, '')
      .trim();
    const dishLabel = rawLabel || 'ხინკალი';
    const dishEntry = dishMap.get(dishLabel) ?? { label: dishLabel, count: 0, totalGel: 0 };
    dishEntry.count += 1;
    dishEntry.totalGel += amt;
    dishMap.set(dishLabel, dishEntry);

    const donorKey = cleanName.toLowerCase();
    const donorEntry = donorMap.get(donorKey) ?? { name: cleanName, totalGel: 0, donations: 0 };
    donorEntry.totalGel += amt;
    donorEntry.donations += 1;
    donorMap.set(donorKey, donorEntry);

    const ts = new Date(r.paid_ts);
    const key =
      period === 'day'
        ? `${ts.getUTCFullYear()}-${ts.getUTCMonth()}-${ts.getUTCDate()}-${ts.getUTCHours()}`
        : `${ts.getUTCFullYear()}-${ts.getUTCMonth()}-${ts.getUTCDate()}`;
    const idx = bucketIndex.get(key);
    if (idx !== undefined) {
      buckets[idx].amountGel += amt;
      buckets[idx].count += 1;
    }
  }

  const dishes = Array.from(dishMap.values())
    .sort((a, b) => b.totalGel - a.totalGel)
    .slice(0, 8)
    .map((d) => ({
      ...d,
      pct: grossGel > 0 ? Math.round((d.totalGel / grossGel) * 100) : 0,
    }));

  const topDonors = Array.from(donorMap.values())
    .sort((a, b) => b.totalGel - a.totalGel)
    .slice(0, 8);

  return c.json({
    period,
    creatorName: creator.name,
    commissionPercent: settings.commissionPercent,
    totals: {
      grossGel,
      netGel: Math.floor(grossGel * netFactor),
      donationsCount: rows.length,
      khinkaliCount,
      uniqueDonors: uniqueNames.size,
      avgGel: rows.length > 0 ? Math.round((grossGel / rows.length) * 10) / 10 : 0,
      topDish: dishes[0]?.label || null,
    },
    series: buckets,
    dishes,
    topDonors,
  });
});

// ---------------------------------------------------------------------------
// Moderation, Anti-Troll & Copyright Protection
// ---------------------------------------------------------------------------

meRoutes.get('/moderation', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const pendingRes = await query<{
    id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    gif_url: string;
    created_at: string;
  }>(
    `SELECT id, supporter_name, khinkali_count, amount_gel, message, tier_label, gif_url, created_at
     FROM supports
     WHERE creator_id = $1 AND payment_status = 'paid' AND alert_status = 'pending'
     ORDER BY COALESCE(paid_at, created_at) ASC
     LIMIT 30`,
    [creator.id]
  );

  return c.json({
    settings: {
      profanityFilterEnabled: creator.profanity_filter_enabled !== false,
      blockedWords: creator.blocked_words || '',
      alertModerationEnabled: Boolean(creator.alert_moderation_enabled),
      allowExternalGifs: creator.allow_external_gifs !== false,
      blockLinksInMessages: creator.block_links_in_messages !== false,
    },
    pendingAlerts: pendingRes.rows.map((r) => ({
      id: r.id,
      supporterName: r.supporter_name,
      khinkaliCount: r.khinkali_count,
      amountGel: r.amount_gel,
      message: r.message,
      tierLabel: r.tier_label || '',
      gifUrl: r.gif_url || '',
      createdAt: r.created_at,
    })),
  });
});

meRoutes.patch('/moderation', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = moderationSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  await query(
    `UPDATE creators
     SET profanity_filter_enabled = $1,
         blocked_words = $2,
         alert_moderation_enabled = $3,
         allow_external_gifs = $4,
         block_links_in_messages = $5,
         updated_at = NOW()
     WHERE id = $6`,
    [
      parsed.data.profanityFilterEnabled,
      parsed.data.blockedWords,
      parsed.data.alertModerationEnabled,
      parsed.data.allowExternalGifs,
      parsed.data.blockLinksInMessages,
      creator.id,
    ]
  );

  return c.json({ ok: true, settings: parsed.data });
});

meRoutes.post('/alerts/skip', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  emitCreatorEvent(creator.slug, {
    type: 'alert_skip',
    timestamp: new Date().toISOString(),
  });
  return c.json({ ok: true });
});

meRoutes.post('/alerts/:id/approve', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const id = c.req.param('id');
  const res = await query<{
    id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    gif_url: string;
  }>(
    `UPDATE supports
     SET alert_status = 'approved'
     WHERE id = $1 AND creator_id = $2 AND payment_status = 'paid' AND alert_status = 'pending'
     RETURNING id, supporter_name, khinkali_count, amount_gel, message, tier_label, gif_url`,
    [id, creator.id]
  );
  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'ალერტი ვერ მოიძებნა' }, 404);
  }

  const isVip =
    (row.tier_label || '').toLowerCase().includes('თამად') ||
    (row.tier_label || '').toLowerCase().includes('tamada') ||
    row.amount_gel >= 250;
  const [stats, activeGoals] = await Promise.all([
    computeCreatorStats(creator),
    listCreatorGoals(creator.id, { includeInactive: false }),
  ]);
  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
  const alertTier = matchAlertTier(parseAlertTiers(creator.alert_tiers), row.amount_gel);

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

  return c.json({ ok: true });
});

meRoutes.post('/alerts/:id/reject', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const id = c.req.param('id');
  const res = await query(
    `UPDATE supports
     SET alert_status = 'rejected', hidden = TRUE
     WHERE id = $1 AND creator_id = $2 AND alert_status = 'pending'
     RETURNING id`,
    [id, creator.id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'ალერტი ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true });
});
