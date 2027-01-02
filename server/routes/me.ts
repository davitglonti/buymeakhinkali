import { Hono } from 'hono';
import { query } from '../db';
import { requireAuth } from '../auth';
import {
  computeCreatorStats,
  computeTopDonors,
  formatGeorgianDate,
  matchAlertTier,
  parseAlertTiers,
  serializeCreator,
  type CreatorRow,
} from '../ledger';
import {
  alertTiersUpdateSchema,
  extrasUpdateSchema,
  replySchema,
} from '../validation';
import { listCreatorGoals } from '../goals';
import { emitDonationAlert } from '../events';
import { sendTelegramDonationNotice } from '../telegram';
import type { AppEnv } from '../types';
import { getCreatorForUser } from './me/helpers';
import { analyticsRoutes } from './me/analytics';
import { goalsRoutes } from './me/goals';
import { mediaRoutes } from './me/media';
import { moderationRoutes } from './me/moderation';
import { moduleRoutes } from './me/modules';
import { payoutRoutes } from './me/payouts';
import { profileRoutes } from './me/profile';
import { sentDonationsRoutes } from './me/sentDonations';

export const meRoutes = new Hono<AppEnv>();

meRoutes.use('*', requireAuth);

meRoutes.route('/', analyticsRoutes);
meRoutes.route('/', goalsRoutes);
meRoutes.route('/', mediaRoutes);
meRoutes.route('/', moderationRoutes);
meRoutes.route('/', moduleRoutes);
meRoutes.route('/', payoutRoutes);
meRoutes.route('/', profileRoutes);
meRoutes.route('/', sentDonationsRoutes);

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
