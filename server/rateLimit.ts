import type { Context, Next } from 'hono';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Periodic cleanup so memory never grows unbounded
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets.entries()) {
    if (v.resetAt <= now) buckets.delete(k);
  }
}, 60_000).unref();

function getClientIp(c: Context): string {
  const fwd = c.req.header('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return c.req.header('x-real-ip') || 'local';
}

export function rateLimit(options: { key: string; max: number; windowMs: number }) {
  return async (c: Context, next: Next) => {
    const ip = getClientIp(c);
    const bucketKey = `${options.key}:${ip}`;
    const now = Date.now();
    const existing = buckets.get(bucketKey);

    if (!existing || existing.resetAt <= now) {
      buckets.set(bucketKey, { count: 1, resetAt: now + options.windowMs });
      await next();
      return;
    }

    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      c.header('Retry-After', String(retrySec));
      return c.json(
        { error: `ძალიან ბევრი მცდელობა — სცადეთ ${retrySec} წამში` },
        429
      );
    }

    existing.count += 1;
    await next();
  };
}
