import { Hono } from 'hono';
import { query } from '../../db';
import { mediaSettingsSchema } from '../../validation';
import { emitCreatorEvent } from '../../events';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const mediaRoutes = new Hono<AppEnv>();

mediaRoutes.get('/media-queue', async (c) => {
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

mediaRoutes.patch('/media-settings', async (c) => {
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

mediaRoutes.post('/media-queue/:id/play', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');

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

mediaRoutes.post('/media-queue/:id/skip', async (c) => {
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

mediaRoutes.post('/media-queue/skip-current', async (c) => {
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

mediaRoutes.post('/media-queue/test', async (c) => {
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
    youtubeVideoId: 'jfKfPfyJRdk',
    startSeconds: 0,
    durationSeconds,
    message: 'სატესტო YouTube ვიდეო სტრიმზე!',
    timestamp: new Date().toISOString(),
  });

  return c.json({ ok: true });
});
