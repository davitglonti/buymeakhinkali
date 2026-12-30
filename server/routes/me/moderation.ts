import { Hono } from 'hono';
import { query } from '../../db';
import { computeCreatorStats, matchAlertTier, parseAlertTiers } from '../../ledger';
import { moderationSettingsSchema } from '../../validation';
import { listCreatorGoals } from '../../goals';
import { emitCreatorEvent, emitDonationAlert } from '../../events';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const moderationRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Moderation, Anti-Troll & Copyright Protection
// ---------------------------------------------------------------------------

moderationRoutes.get('/moderation', async (c) => {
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

moderationRoutes.patch('/moderation', async (c) => {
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

moderationRoutes.post('/alerts/skip', async (c) => {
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

moderationRoutes.post('/alerts/:id/approve', async (c) => {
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

moderationRoutes.post('/alerts/:id/reject', async (c) => {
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
