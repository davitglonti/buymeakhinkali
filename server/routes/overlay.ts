import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { query } from '../db';
import { computeCreatorStats, parseAlertTiers, type CreatorRow } from '../ledger';
import { getGoalByIdForCreator, listCreatorGoals } from '../goals';
import { subscribeToCreatorEvents } from '../events';
import type { AppEnv } from '../types';

export const overlayRoutes = new Hono<AppEnv>();

overlayRoutes.get('/:slug/state', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const key = c.req.query('key') || '';

  const res = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = res.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.overlay_key && key !== creator.overlay_key) {
    return c.json({ error: 'არასწორი overlay გასაღები' }, 403);
  }

  const [stats, goals] = await Promise.all([
    computeCreatorStats(creator),
    listCreatorGoals(creator.id, { includeInactive: false }),
  ]);
  const primaryGoal = goals.find((g) => g.isPrimary) ?? goals[0] ?? null;

  return c.json({
    creatorName: creator.name,
    slug: creator.slug,
    goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
    goalTheme: primaryGoal ? primaryGoal.theme : 'classic',
    weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
    weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
    primaryGoal,
    goals,
    alertTiers: parseAlertTiers(creator.alert_tiers),
    khinkaliPrice: creator.khinkali_price,
    ttsEnabled: creator.tts_enabled !== false,
  });
});

overlayRoutes.get('/:slug/goal/:goalId/state', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const goalId = c.req.param('goalId');
  const key = c.req.query('key') || '';

  const res = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = res.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.overlay_key && key !== creator.overlay_key) {
    return c.json({ error: 'არასწორი overlay გასაღები' }, 403);
  }

  const goal = await getGoalByIdForCreator(creator.id, goalId);
  if (!goal || !goal.isActive) {
    return c.json({ goal: null, creatorName: creator.name, slug: creator.slug });
  }

  return c.json({
    creatorName: creator.name,
    slug: creator.slug,
    goal,
    khinkaliPrice: creator.khinkali_price,
  });
});

overlayRoutes.get('/:slug/stream', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const key = c.req.query('key') || '';

  const res = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = res.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.overlay_key && key !== creator.overlay_key) {
    return c.json({ error: 'არასწორი overlay გასაღები' }, 403);
  }

  return streamSSE(c, async (stream) => {
    await stream.writeSSE({
      event: 'connected',
      data: JSON.stringify({ ok: true, slug: creator.slug }),
    });

    const unsubscribe = subscribeToCreatorEvents(creator.slug, (evt) => {
      void stream.writeSSE({
        event: evt.type,
        data: JSON.stringify(evt),
      });
    });

    const keepAlive = setInterval(() => {
      void stream.writeSSE({ event: 'ping', data: String(Date.now()) });
    }, 25000);

    await new Promise<void>((resolve) => {
      stream.onAbort(() => {
        clearInterval(keepAlive);
        unsubscribe();
        resolve();
      });
    });
  });
});
