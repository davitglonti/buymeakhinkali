import type { Context, Next } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { query } from './db';

const LOOPBACK_IPS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function normalizeIp(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.trim().replace(/^::ffff:/i, (m) => m.toLowerCase());
}

function isLoopbackIp(ip: string): boolean {
  const n = normalizeIp(ip);
  return LOOPBACK_IPS.has(n) || n === '127.0.0.1' || n === '::1';
}

function getConfiguredTrustedProxies(): Set<string> {
  const set = new Set<string>(LOOPBACK_IPS);
  const raw = process.env.TRUSTED_PROXY_IPS;
  if (raw) {
    for (const part of raw.split(',')) {
      const ip = normalizeIp(part);
      if (ip) set.add(ip);
    }
  }
  return set;
}

export interface ClientIpInput {
  remoteAddress?: string;
  xForwardedFor?: string;
  xRealIp?: string;
  trustProxyMode?: 'auto' | 'true' | 'false';
  trustedProxies?: Set<string>;
}

/**
 * Resolves the real client IP while defending against X-Forwarded-For spoofing.
 * - Only trusts proxy headers when connected through a trusted proxy (loopback / Caddy by default,
 *   or explicitly configured via TRUST_PROXY / TRUSTED_PROXY_IPS).
 * - Walks X-Forwarded-For from right to left so attacker-prepended entries are ignored.
 */
export function resolveClientIp(input: ClientIpInput): string {
  const remote = normalizeIp(input.remoteAddress);
  const trusted = input.trustedProxies ?? getConfiguredTrustedProxies();
  const mode =
    input.trustProxyMode ??
    ((process.env.TRUST_PROXY || 'auto').trim().toLowerCase() as 'auto' | 'true' | 'false');

  const isTrustedProxy =
    mode === 'true'
      ? true
      : mode === 'false'
        ? false
        : Boolean(remote) && (isLoopbackIp(remote) || trusted.has(remote));

  if (!isTrustedProxy) {
    return remote || 'unknown';
  }

  if (input.xForwardedFor) {
    const hops = input.xForwardedFor
      .split(',')
      .map((s) => normalizeIp(s))
      .filter(Boolean);
    for (let i = hops.length - 1; i >= 0; i -= 1) {
      const hop = hops[i];
      if (!isLoopbackIp(hop) && !trusted.has(hop)) {
        return hop;
      }
    }
    if (hops.length > 0) {
      return hops[0];
    }
  }

  const realIp = normalizeIp(input.xRealIp);
  if (realIp) return realIp;
  return remote || 'unknown';
}

function getClientIp(c: Context): string {
  let remoteAddress = '';
  try {
    remoteAddress = getConnInfo(c).remote.address || '';
  } catch {
    remoteAddress = '';
  }

  return resolveClientIp({
    remoteAddress,
    xForwardedFor: c.req.header('x-forwarded-for'),
    xRealIp: c.req.header('x-real-ip'),
  });
}

let lastCleanupAt = 0;
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;

export function rateLimit(options: { key: string; max: number; windowMs: number }) {
  return async (c: Context, next: Next) => {
    const ip = getClientIp(c);
    const bucketKey = `${options.key}:${ip}`;
    const now = Date.now();
    const nextResetIso = new Date(now + options.windowMs).toISOString();

    if (now - lastCleanupAt > CLEANUP_INTERVAL_MS) {
      lastCleanupAt = now;
      void query('DELETE FROM rate_limits WHERE reset_at < NOW()').catch(() => {});
    }

    const res = await query<{ count: number; reset_at: string | Date }>(
      `INSERT INTO rate_limits (bucket_key, count, reset_at)
       VALUES ($1, 1, $2::timestamptz)
       ON CONFLICT (bucket_key) DO UPDATE SET
         count = CASE
           WHEN rate_limits.reset_at <= NOW() THEN 1
           ELSE rate_limits.count + 1
         END,
         reset_at = CASE
           WHEN rate_limits.reset_at <= NOW() THEN $2::timestamptz
           ELSE rate_limits.reset_at
         END
       RETURNING count, reset_at`,
      [bucketKey, nextResetIso]
    );

    const row = res.rows[0];
    if (row && Number(row.count) > options.max) {
      const resetMs = new Date(row.reset_at).getTime();
      const retrySec = Math.max(1, Math.ceil((resetMs - now) / 1000));
      c.header('Retry-After', String(retrySec));
      return c.json(
        { error: `ძალიან ბევრი მცდელობა — სცადეთ ${retrySec} წამში` },
        429
      );
    }

    await next();
  };
}
