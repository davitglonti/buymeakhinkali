import crypto from 'node:crypto';
import { query } from './db';

export type LivePlatform = 'twitch' | 'youtube' | '';

export interface LiveStreamInfo {
  platform: 'twitch' | 'youtube';
  url: string;
  title: string;
  viewerCount: number;
  startedAt: string;
  channelId?: string;
}

export interface ParsedYouTubeChannel {
  type: 'channel_id' | 'handle' | 'custom';
  value: string;
  canonicalLiveUrl: string;
}

const DEFAULT_POLL_INTERVAL_MS = 90_000;
const YOUTUBE_CHECK_COOLDOWN_MS = 3 * 60_000;
const FETCH_TIMEOUT_MS = 6_000;
const USER_AGENT =
  'Mozilla/5.0 (compatible; BuyMeAKhinkaliBot/1.0; +https://buymeakhinkali.ge)';

let twitchTokenCache: { token: string; expiresAt: number } | null = null;
let twitchMissingLogged = false;
let pollerTimer: NodeJS.Timeout | null = null;
let pollInFlight = false;

/**
 * Extracts a normalized Twitch login name (3-25 lowercase letters, digits, or underscores).
 */
export function parseTwitchLogin(raw: string | null | undefined): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (/twitch\.tv/i.test(trimmed)) {
    try {
      const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
      const host = url.hostname.replace(/^(www|m)\./i, '').toLowerCase();
      if (host !== 'twitch.tv') return null;
      candidate = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } catch {
      return null;
    }
  } else if (candidate.startsWith('@')) {
    candidate = candidate.slice(1);
  } else if (candidate.includes('/') || candidate.includes(' ')) {
    return null;
  }

  const login = candidate.toLowerCase();
  return /^[a-z0-9_]{3,25}$/.test(login) ? login : null;
}

/**
 * Parses a YouTube channel URL, @handle, or UC... channel ID into a canonical /live URL.
 */
export function parseYouTubeChannelInput(
  raw: string | null | undefined
): ParsedYouTubeChannel | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  if (/^UC[A-Za-z0-9_-]{20,28}$/.test(trimmed)) {
    return {
      type: 'channel_id',
      value: trimmed,
      canonicalLiveUrl: `https://www.youtube.com/channel/${trimmed}/live`,
    };
  }

  if (/^@[A-Za-z0-9_.-]{3,60}$/.test(trimmed)) {
    return {
      type: 'handle',
      value: trimmed,
      canonicalLiveUrl: `https://www.youtube.com/${trimmed}/live`,
    };
  }

  if (!/youtube\.com/i.test(trimmed)) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m)\./i, '').toLowerCase();
  if (host !== 'youtube.com') return null;

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;

  if (parts[0].startsWith('@') && /^@[A-Za-z0-9_.-]{3,60}$/.test(parts[0])) {
    return {
      type: 'handle',
      value: parts[0],
      canonicalLiveUrl: `https://www.youtube.com/${parts[0]}/live`,
    };
  }

  if (parts[0] === 'channel' && parts[1] && /^UC[A-Za-z0-9_-]{20,28}$/.test(parts[1])) {
    return {
      type: 'channel_id',
      value: parts[1],
      canonicalLiveUrl: `https://www.youtube.com/channel/${parts[1]}/live`,
    };
  }

  if ((parts[0] === 'c' || parts[0] === 'user') && parts[1]) {
    const slug = parts[1].replace(/[^A-Za-z0-9_.-]/g, '');
    if (slug.length >= 2) {
      return {
        type: 'custom',
        value: slug,
        canonicalLiveUrl: `https://www.youtube.com/${parts[0]}/${slug}/live`,
      };
    }
  }

  return null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function decodeJsonString(input: string): string {
  try {
    return JSON.parse(`"${input.replace(/"/g, '\\"')}"`) as string;
  } catch {
    return input;
  }
}

/**
 * Extracts YouTube live status and canonical UC... channel ID from a /live HTML page.
 * Ignores upcoming scheduled streams and regular VODs.
 */
export function parseYouTubeLiveHtml(html: string): {
  channelId: string | null;
  live: LiveStreamInfo | null;
} {
  const channelMatch =
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{20,28})"/) ||
    html.match(/<meta\s+itemprop="channelId"\s+content="(UC[A-Za-z0-9_-]{20,28})"/i);
  const channelId = channelMatch?.[1] || null;

  const isUpcoming = /"isUpcoming"\s*:\s*true/.test(html);
  const isLiveNowFlag = /"isLiveNow"\s*:\s*true/.test(html);
  const isLiveBroadcastMeta = /<meta\s+itemprop="isLiveBroadcast"\s+content="True"/i.test(html);
  const hasStartNoEnd =
    /"liveBroadcastDetails"\s*:\s*\{[^}]*"isLiveNow"\s*:\s*true/.test(html);
  const isLivePlayerFlag = /"isLive"\s*:\s*true/.test(html);

  const isLive =
    !isUpcoming && (isLiveNowFlag || hasStartNoEnd || (isLiveBroadcastMeta && isLivePlayerFlag));

  if (!isLive) {
    return { channelId, live: null };
  }

  const videoIdMatch =
    html.match(/<link\s+rel="canonical"\s+href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})"/i) ||
    html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
  const videoId = videoIdMatch?.[1];
  if (!videoId) {
    return { channelId, live: null };
  }

  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i);
  const jsonTitleMatch = html.match(/"title":"((?:\\.|[^"\\]){1,180})","lengthSeconds"/);
  const title = ogTitleMatch?.[1]
    ? decodeHtmlEntities(ogTitleMatch[1]).slice(0, 140)
    : jsonTitleMatch?.[1]
      ? decodeJsonString(jsonTitleMatch[1]).slice(0, 140)
      : 'YouTube Live';

  const viewerMatch =
    html.match(/"concurrentViewers"\s*:\s*"(\d+)"/) ||
    html.match(/"viewCount"\s*:\s*\{"runs"\s*:\s*\[\{"text"\s*:\s*"([\d,\s]+)"\}/);
  const viewerCount = viewerMatch?.[1]
    ? Math.max(0, parseInt(viewerMatch[1].replace(/[^\d]/g, ''), 10) || 0)
    : 0;

  const startMatch = html.match(/"startTimestamp"\s*:\s*"([^"]+)"/);
  const startedAt =
    startMatch?.[1] && !Number.isNaN(Date.parse(startMatch[1]))
      ? new Date(startMatch[1]).toISOString()
      : new Date().toISOString();

  return {
    channelId,
    live: {
      platform: 'youtube',
      url: `https://www.youtube.com/watch?v=${videoId}`,
      title,
      viewerCount,
      startedAt,
      channelId: channelId || undefined,
    },
  };
}

/**
 * Extracts videoId + channelId from a YouTube WebSub (PubSubHubbub) Atom XML notification.
 */
export function parseYouTubeAtomFeed(
  xml: string
): Array<{ videoId: string; channelId: string; title: string }> {
  const entries: Array<{ videoId: string; channelId: string; title: string }> = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const videoId = block.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/i)?.[1];
    const channelId = block.match(/<yt:channelId>(UC[A-Za-z0-9_-]{20,28})<\/yt:channelId>/i)?.[1];
    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '';
    if (videoId && channelId) {
      entries.push({
        videoId,
        channelId,
        title: decodeHtmlEntities(titleRaw.trim()).slice(0, 140),
      });
    }
  }
  return entries;
}

/**
 * Verifies Twitch EventSub HMAC-SHA256 webhook signature using timingSafeEqual.
 */
export function verifyTwitchEventSubSignature(params: {
  messageId: string | undefined;
  timestamp: string | undefined;
  rawBody: string;
  signatureHeader: string | undefined;
  secret: string;
}): boolean {
  if (!params.messageId || !params.timestamp || !params.signatureHeader || !params.secret) {
    return false;
  }
  const hmac = crypto
    .createHmac('sha256', params.secret)
    .update(params.messageId + params.timestamp + params.rawBody)
    .digest('hex');
  const expected = Buffer.from(`sha256=${hmac}`, 'utf8');
  const received = Buffer.from(params.signatureHeader.trim(), 'utf8');
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

export function getTwitchWebhookSecret(): string {
  return (
    process.env.TWITCH_WEBHOOK_SECRET?.trim() ||
    process.env.APP_SECRET?.trim() ||
    ''
  );
}

export function getYouTubeWebSubVerifyToken(channelId: string): string {
  const secret = process.env.APP_SECRET?.trim() || 'dev-bmak-websub-secret';
  return crypto.createHmac('sha256', secret).update(`yt-websub:${channelId}`).digest('hex').slice(0, 32);
}

async function getTwitchAppToken(): Promise<string | null> {
  const clientId = process.env.TWITCH_CLIENT_ID?.trim();
  const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    if (!twitchMissingLogged) {
      twitchMissingLogged = true;
      console.log(
        '[live] Twitch Helix API skipped: set TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET to enable auto-detection.'
      );
    }
    return null;
  }

  if (twitchTokenCache && twitchTokenCache.expiresAt > Date.now() + 60_000) {
    return twitchTokenCache.token;
  }

  const res = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Twitch token request failed: HTTP ${res.status}`);
  }
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('Twitch token missing access_token');
  }
  twitchTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(300, Number(data.expires_in ?? 3600)) * 1000,
  };
  return twitchTokenCache.token;
}

/**
 * Checks up to 100 Twitch logins per single Helix API request.
 */
export async function checkTwitchStreams(logins: string[]): Promise<Map<string, LiveStreamInfo> | null> {
  const unique = Array.from(new Set(logins.map((l) => l.toLowerCase()).filter(Boolean)));
  if (unique.length === 0) return new Map();

  const token = await getTwitchAppToken();
  const clientId = process.env.TWITCH_CLIENT_ID?.trim();
  if (!token || !clientId) return null;

  const liveMap = new Map<string, LiveStreamInfo>();
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    const params = new URLSearchParams();
    for (const login of chunk) params.append('user_login', login);

    const res = await fetch(`https://api.twitch.tv/helix/streams?${params.toString()}`, {
      headers: {
        'Client-ID': clientId,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (res.status === 401) {
      twitchTokenCache = null;
      return null;
    }
    if (!res.ok) {
      console.warn(`[live] Twitch Helix HTTP ${res.status}`);
      return null;
    }

    const body = (await res.json()) as {
      data?: Array<{
        user_login: string;
        title: string;
        viewer_count: number;
        started_at: string;
        type: string;
      }>;
    };

    for (const stream of body.data ?? []) {
      if (stream.type !== 'live') continue;
      const login = stream.user_login.toLowerCase();
      liveMap.set(login, {
        platform: 'twitch',
        url: `https://www.twitch.tv/${login}`,
        title: (stream.title || 'Twitch Live').slice(0, 140),
        viewerCount: Math.max(0, Number(stream.viewer_count ?? 0)),
        startedAt: stream.started_at || new Date().toISOString(),
      });
    }
  }

  return liveMap;
}

/**
 * Checks a single YouTube channel via its /live endpoint (0 Data API quota).
 */
export async function checkYouTubeLiveByChannel(
  parsed: ParsedYouTubeChannel
): Promise<{ channelId: string | null; live: LiveStreamInfo | null }> {
  const res = await fetch(parsed.canonicalLiveUrl, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept-Language': 'en-US,en;q=0.9',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    return { channelId: null, live: null };
  }
  const html = await res.text();
  return parseYouTubeLiveHtml(html);
}

/**
 * Verifies a specific YouTube videoId is live using Data API v3 `videos.list` (1 unit, never `search.list`).
 * Falls back to `/live` HTML detection when YOUTUBE_API_KEY is not set.
 */
export async function verifyYouTubeVideoLive(
  videoId: string,
  channelId: string
): Promise<LiveStreamInfo | null> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    const res = await checkYouTubeLiveByChannel({
      type: 'channel_id',
      value: channelId,
      canonicalLiveUrl: `https://www.youtube.com/channel/${channelId}/live`,
    });
    return res.live;
  }

  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${encodeURIComponent(
    videoId
  )}&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      snippet?: {
        title?: string;
        liveBroadcastContent?: string;
      };
      liveStreamingDetails?: {
        actualStartTime?: string;
        actualEndTime?: string;
        concurrentViewers?: string;
      };
    }>;
  };
  const item = data.items?.[0];
  if (!item) return null;

  const liveNow =
    item.snippet?.liveBroadcastContent === 'live' &&
    Boolean(item.liveStreamingDetails?.actualStartTime) &&
    !item.liveStreamingDetails?.actualEndTime;

  if (!liveNow) return null;

  return {
    platform: 'youtube',
    url: `https://www.youtube.com/watch?v=${item.id}`,
    title: (item.snippet?.title || 'YouTube Live').slice(0, 140),
    viewerCount: Math.max(0, parseInt(item.liveStreamingDetails?.concurrentViewers || '0', 10) || 0),
    startedAt: item.liveStreamingDetails?.actualStartTime || new Date().toISOString(),
    channelId,
  };
}

/**
 * Requests a Google PubSubHubbub (WebSub) subscription for a creator's YouTube channel.
 * Requires PUBLIC_APP_URL to be a public https:// origin.
 */
export async function subscribeYouTubeWebSub(channelId: string): Promise<boolean> {
  const appUrl = (process.env.PUBLIC_APP_URL || '').trim().replace(/\/$/, '');
  if (!appUrl.startsWith('https://') || !/^UC[A-Za-z0-9_-]{20,28}$/.test(channelId)) {
    return false;
  }

  const callbackUrl = `${appUrl}/api/live/youtube/webhook`;
  const topicUrl = `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${channelId}`;
  const verifyToken = getYouTubeWebSubVerifyToken(channelId);

  const res = await fetch('https://pubsubhubbub.appspot.com/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      'hub.callback': callbackUrl,
      'hub.topic': topicUrl,
      'hub.verify': 'async',
      'hub.mode': 'subscribe',
      'hub.verify_token': verifyToken,
      'hub.lease_seconds': '432000', // 5 days
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  return res.ok || res.status === 202;
}

interface CreatorLiveRow {
  id: string;
  social_twitch: string;
  social_youtube: string;
  youtube_channel_id: string;
  is_live: boolean;
  live_platform: string;
  live_url: string;
  live_title: string;
  live_viewer_count: number;
  live_checked_at: string | null;
}

async function applyLiveResult(creatorId: string, live: LiveStreamInfo | null): Promise<void> {
  if (live) {
    await query(
      `UPDATE creators
       SET is_live = TRUE,
           live_platform = $1,
           live_url = $2,
           live_title = $3,
           live_viewer_count = $4,
           live_started_at = CASE WHEN is_live = FALSE THEN $5::timestamptz ELSE COALESCE(live_started_at, $5::timestamptz) END,
           live_checked_at = NOW(),
           updated_at = NOW()
       WHERE id = $6`,
      [live.platform, live.url, live.title, live.viewerCount, live.startedAt, creatorId]
    );
    return;
  }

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
     WHERE id = $1`,
    [creatorId]
  );
}

/**
 * Checks a single creator's Twitch and YouTube live status immediately (e.g. after saving settings).
 */
export async function checkCreatorLiveNow(creatorId: string): Promise<void> {
  const res = await query<CreatorLiveRow>(
    `SELECT id, social_twitch, social_youtube, youtube_channel_id,
            is_live, live_platform, live_url, live_title, live_viewer_count, live_checked_at
     FROM creators
     WHERE id = $1 AND suspended = FALSE
     LIMIT 1`,
    [creatorId]
  );
  const creator = res.rows[0];
  if (!creator) return;

  const twitchLogin = parseTwitchLogin(creator.social_twitch);
  let twitchLive: LiveStreamInfo | null = null;
  let twitchChecked = false;
  if (twitchLogin) {
    try {
      const map = await checkTwitchStreams([twitchLogin]);
      if (map !== null) {
        twitchChecked = true;
        twitchLive = map.get(twitchLogin) ?? null;
      }
    } catch {
      twitchChecked = false;
    }
  }

  if (twitchLive) {
    await applyLiveResult(creator.id, twitchLive);
    return;
  }

  const ytParsed = parseYouTubeChannelInput(creator.social_youtube);
  let ytLive: LiveStreamInfo | null = null;
  let ytChecked = false;
  if (ytParsed) {
    try {
      const ytRes = await checkYouTubeLiveByChannel(ytParsed);
      ytChecked = true;
      ytLive = ytRes.live;
      if (ytRes.channelId && ytRes.channelId !== creator.youtube_channel_id) {
        await query('UPDATE creators SET youtube_channel_id = $1 WHERE id = $2', [
          ytRes.channelId,
          creator.id,
        ]);
        void subscribeYouTubeWebSub(ytRes.channelId).catch(() => {});
      }
    } catch {
      ytChecked = false;
    }
  }

  if (ytLive) {
    await applyLiveResult(creator.id, ytLive);
  } else if (twitchChecked || ytChecked || (!twitchLogin && !ytParsed)) {
    await applyLiveResult(creator.id, null);
  }
}

export async function runLiveStatusPollCycle(): Promise<void> {
  if (pollInFlight) return;
  pollInFlight = true;
  try {
    const res = await query<CreatorLiveRow>(
      `SELECT id, social_twitch, social_youtube, youtube_channel_id,
              is_live, live_platform, live_url, live_title, live_viewer_count, live_checked_at
       FROM creators
       WHERE suspended = FALSE
         AND (TRIM(social_twitch) <> '' OR TRIM(social_youtube) <> '')`
    );
    const creators = res.rows;
    if (creators.length === 0) return;

    // 1. Batch all Twitch channels into minimal Helix API requests (100/request)
    const twitchPairs: Array<{ creator: CreatorLiveRow; login: string }> = [];
    for (const cr of creators) {
      const login = parseTwitchLogin(cr.social_twitch);
      if (login) twitchPairs.push({ creator: cr, login });
    }

    let twitchResults: Map<string, LiveStreamInfo> | null = null;
    if (twitchPairs.length > 0) {
      try {
        twitchResults = await checkTwitchStreams(twitchPairs.map((p) => p.login));
      } catch (err) {
        console.warn('[live] Twitch poll error:', err instanceof Error ? err.message : err);
      }
    }

    const now = Date.now();
    const resolvedTwitchLiveIds = new Set<string>();

    for (const pair of twitchPairs) {
      if (twitchResults === null) break;
      const live = twitchResults.get(pair.login) ?? null;
      if (live) {
        resolvedTwitchLiveIds.add(pair.creator.id);
        await applyLiveResult(pair.creator.id, live);
      } else if (pair.creator.is_live && pair.creator.live_platform === 'twitch') {
        await applyLiveResult(pair.creator.id, null);
      }
    }

    // 2. Check YouTube channels politely (respect cooldown, skip those already live on Twitch)
    for (const cr of creators) {
      if (resolvedTwitchLiveIds.has(cr.id)) continue;
      const ytParsed = parseYouTubeChannelInput(cr.social_youtube);
      if (!ytParsed) continue;

      const lastCheckedMs = cr.live_checked_at ? Date.parse(cr.live_checked_at) : 0;
      if (lastCheckedMs && now - lastCheckedMs < YOUTUBE_CHECK_COOLDOWN_MS) {
        continue;
      }

      try {
        const ytRes = await checkYouTubeLiveByChannel(ytParsed);
        if (ytRes.channelId && ytRes.channelId !== cr.youtube_channel_id) {
          await query('UPDATE creators SET youtube_channel_id = $1 WHERE id = $2', [
            ytRes.channelId,
            cr.id,
          ]);
          void subscribeYouTubeWebSub(ytRes.channelId).catch(() => {});
        }
        if (ytRes.live) {
          await applyLiveResult(cr.id, ytRes.live);
        } else if (cr.is_live && cr.live_platform === 'youtube') {
          await applyLiveResult(cr.id, null);
        } else {
          await query('UPDATE creators SET live_checked_at = NOW() WHERE id = $1', [cr.id]);
        }
      } catch {
        // Keep previous state on transient network error
      }
    }
  } finally {
    pollInFlight = false;
  }
}

export function startLiveStatusPoller(): void {
  if (pollerTimer) return;
  const intervalMs = Math.max(
    30_000,
    Number(process.env.LIVE_POLL_INTERVAL_MS || DEFAULT_POLL_INTERVAL_MS)
  );

  // Initial warm check shortly after startup so boot stays fast
  const initial = setTimeout(() => {
    runLiveStatusPollCycle().catch((err) => {
      console.warn('[live] Initial poll failed:', err instanceof Error ? err.message : err);
    });
  }, 5_000);
  initial.unref();

  pollerTimer = setInterval(() => {
    runLiveStatusPollCycle().catch((err) => {
      console.warn('[live] Poll cycle failed:', err instanceof Error ? err.message : err);
    });
  }, intervalMs);
  pollerTimer.unref();
}
