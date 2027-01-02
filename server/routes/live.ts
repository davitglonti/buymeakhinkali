import { Hono } from 'hono';
import { query } from '../db';
import {
  getTwitchWebhookSecret,
  getYouTubeWebSubVerifyToken,
  parseYouTubeAtomFeed,
  verifyTwitchEventSubSignature,
  verifyYouTubeVideoLive,
} from '../liveStatus';
import type { AppEnv } from '../types';

export const liveRoutes = new Hono<AppEnv>();

/**
 * Twitch EventSub Webhook (`stream.online` / `stream.offline`).
 * Requires TWITCH_WEBHOOK_SECRET (or APP_SECRET) and HTTPS callback URL.
 */
liveRoutes.post('/twitch/webhook', async (c) => {
  const secret = getTwitchWebhookSecret();
  if (!secret) {
    return c.json({ error: 'Webhook secret not configured' }, 503);
  }

  const rawBody = await c.req.text();
  const valid = verifyTwitchEventSubSignature({
    messageId: c.req.header('Twitch-Eventsub-Message-Id'),
    timestamp: c.req.header('Twitch-Eventsub-Message-Timestamp'),
    rawBody,
    signatureHeader: c.req.header('Twitch-Eventsub-Message-Signature'),
    secret,
  });
  if (!valid) {
    return c.json({ error: 'Invalid signature' }, 403);
  }

  const messageType = c.req.header('Twitch-Eventsub-Message-Type') || '';
  let payload: {
    challenge?: string;
    subscription?: { type?: string };
    event?: {
      broadcaster_user_login?: string;
      started_at?: string;
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400);
  }

  if (messageType === 'webhook_callback_verification' && typeof payload.challenge === 'string') {
    return c.text(payload.challenge, 200);
  }

  if (messageType === 'revocation') {
    return c.body(null, 204);
  }

  const subType = payload.subscription?.type;
  const login = payload.event?.broadcaster_user_login?.toLowerCase();
  if (!login) {
    return c.body(null, 204);
  }

  if (subType === 'stream.online') {
    const startedAt = payload.event?.started_at || new Date().toISOString();
    await query(
      `UPDATE creators
       SET is_live = TRUE,
           live_platform = 'twitch',
           live_url = $1,
           live_title = COALESCE(NULLIF(live_title, ''), 'Twitch Live'),
           live_started_at = $2::timestamptz,
           live_checked_at = NOW(),
           updated_at = NOW()
       WHERE LOWER(social_twitch) LIKE $3
         AND suspended = FALSE`,
      [`https://www.twitch.tv/${login}`, startedAt, `%${login}%`]
    );
  } else if (subType === 'stream.offline') {
    await query(
      `UPDATE creators
       SET is_live = FALSE,
           live_platform = '',
           live_url = '',
           live_title = '',
           live_viewer_count = 0,
           live_started_at = NULL,
           live_checked_at = NOW(),
           updated_at = NOW()
       WHERE LOWER(social_twitch) LIKE $1
         AND live_platform = 'twitch'`,
      [`%${login}%`]
    );
  }

  return c.body(null, 204);
});

/**
 * YouTube PubSubHubbub (WebSub) subscription verification challenge.
 */
liveRoutes.get('/youtube/webhook', (c) => {
  const mode = c.req.query('hub.mode') || '';
  const challenge = c.req.query('hub.challenge') || '';
  const topic = c.req.query('hub.topic') || '';
  const verifyToken = c.req.query('hub.verify_token') || '';

  if ((mode !== 'subscribe' && mode !== 'unsubscribe') || !challenge) {
    return c.text('Invalid request', 400);
  }

  const channelIdMatch = topic.match(/channel_id=(UC[A-Za-z0-9_-]{20,28})/);
  const channelId = channelIdMatch?.[1];
  if (!channelId) {
    return c.text('Invalid topic', 400);
  }

  const expected = getYouTubeWebSubVerifyToken(channelId);
  if (verifyToken !== expected) {
    return c.text('Invalid verify token', 403);
  }

  return c.text(challenge, 200);
});

/**
 * YouTube PubSubHubbub (WebSub) Atom feed notification.
 * Verifies the pushed videoId via `videos.list` (1 unit, never `search.list`)
 * or falls back to /live HTML detection when YOUTUBE_API_KEY is unset.
 */
liveRoutes.post('/youtube/webhook', async (c) => {
  const xml = await c.req.text();
  const entries = parseYouTubeAtomFeed(xml);
  if (entries.length === 0) {
    return c.body(null, 204);
  }

  for (const entry of entries.slice(0, 5)) {
    const creatorRes = await query<{ id: string }>(
      `SELECT id FROM creators
       WHERE youtube_channel_id = $1 AND suspended = FALSE
       LIMIT 1`,
      [entry.channelId]
    );
    const creator = creatorRes.rows[0];
    if (!creator) continue;

    try {
      const live = await verifyYouTubeVideoLive(entry.videoId, entry.channelId);
      if (live) {
        await query(
          `UPDATE creators
           SET is_live = TRUE,
               live_platform = 'youtube',
               live_url = $1,
               live_title = $2,
               live_viewer_count = $3,
               live_started_at = $4::timestamptz,
               live_checked_at = NOW(),
               updated_at = NOW()
           WHERE id = $5`,
          [live.url, live.title || entry.title, live.viewerCount, live.startedAt, creator.id]
        );
      }
    } catch {
      // Ignore transient verification error; background poller will retry
    }
  }

  return c.body(null, 204);
});
