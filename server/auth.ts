import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { Context, Next } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { query } from './db';

const scryptAsync = promisify(crypto.scrypt);
export const SESSION_COOKIE = 'bmak_session';
const SESSION_TTL_DAYS = 14;

export interface AuthUser {
  id: string;
  email: string;
  role: 'creator' | 'admin';
  creatorId: string | null;
  slug: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createSession(c: Context, userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await query('INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [
    token,
    userId,
    expiresAt.toISOString(),
  ]);
  const isHttps =
    c.req.header('x-forwarded-proto') === 'https' ||
    Boolean(process.env.PUBLIC_APP_URL?.startsWith('https://'));
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps,
    path: '/',
    expires: expiresAt,
  });
  return token;
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function destroySession(c: Context): Promise<void> {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await query('DELETE FROM sessions WHERE token = $1', [token]);
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function destroyUserSessions(userId: string): Promise<void> {
  await query('DELETE FROM sessions WHERE user_id = $1', [userId]);
}

export async function getSessionUser(c: Context): Promise<AuthUser | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;

  const res = await query<{
    id: string;
    email: string;
    role: 'creator' | 'admin';
    creator_id: string | null;
    slug: string | null;
  }>(
    `SELECT u.id, u.email, u.role, cr.id AS creator_id, cr.slug
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN creators cr ON cr.user_id = u.id
     WHERE s.token = $1 AND s.expires_at > NOW()`,
    [token]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    role: row.role,
    creatorId: row.creator_id,
    slug: row.slug,
  };
}

export async function requireAuth(c: Context, next: Next) {
  const user = await getSessionUser(c);
  if (!user) {
    return c.json({ error: 'ავტორიზაცია სავალდებულოა' }, 401);
  }
  c.set('user', user);
  await next();
}

export async function requireAdmin(c: Context, next: Next) {
  const user = await getSessionUser(c);
  if (!user) {
    return c.json({ error: 'ავტორიზაცია სავალდებულოა' }, 401);
  }
  if (user.role !== 'admin') {
    return c.json({ error: 'მხოლოდ ადმინისტრატორისთვის' }, 403);
  }
  c.set('user', user);
  await next();
}

export function getWebhookSecret(): string {
  const secret = process.env.APP_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET environment variable must be set in production');
  }
  return 'dev-buymeakhinkali-webhook-secret';
}

export function signWebhookPayload(payload: string): string {
  return crypto.createHmac('sha256', getWebhookSecret()).update(payload).digest('hex');
}

export function verifyWebhookSignature(payload: string, signature: string | undefined): boolean {
  if (!signature) return false;
  const expected = signWebhookPayload(payload);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
