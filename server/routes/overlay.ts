import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { query } from '../db';
import { computeCreatorStats, type CreatorRow } from '../ledger';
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

  const stats = await computeCreatorStats(creator);
  return c.json({
    creatorName: creator.name,
    slug: creator.slug,
    goalTitle: creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: creator.goal_unit?.trim() || 'ხინკალი',
    weeklyCurrent: stats.weeklyCurrent,
    weeklyGoal: creator.weekly_goal,
    khinkaliPrice: creator.khinkali_price,
    ttsEnabled: creator.tts_enabled !== false,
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
