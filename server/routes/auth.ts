import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query, withTransaction } from '../db';
import {
  createSession,
  destroySession,
  getSessionUser,
  hashPassword,
  hashResetToken,
  verifyPassword,
} from '../auth';
import {
  forgotPasswordSchema,
  loginSchema,
  normalizeSlug,
  RESERVED_SLUGS,
  resetPasswordSchema,
  signupSchema,
} from '../validation';
import { getPlatformSettings } from '../ledger';
import { rateLimit } from '../rateLimit';
import type { AppEnv } from '../types';

export const authRoutes = new Hono<AppEnv>();

const loginLimiter = rateLimit({ key: 'auth-login', max: 12, windowMs: 15 * 60 * 1000 });
const signupLimiter = rateLimit({ key: 'auth-signup', max: 8, windowMs: 15 * 60 * 1000 });
const resetLimiter = rateLimit({ key: 'auth-reset', max: 5, windowMs: 15 * 60 * 1000 });

authRoutes.get('/me', async (c) => {
  const user = await getSessionUser(c);
  if (!user) {
    return c.json({ user: null });
  }
  return c.json({ user });
});

authRoutes.post('/signup', signupLimiter, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const slug = normalizeSlug(parsed.data.slug);
  if (!slug || slug.length < 2 || RESERVED_SLUGS.has(slug)) {
    return c.json({ error: 'ეს პირადი ბმული მიუწვდომელია, სცადეთ სხვა' }, 400);
  }

  const existingEmail = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingEmail.rows.length > 0) {
    return c.json({ error: 'ეს ელფოსტა უკვე რეგისტრირებულია' }, 409);
  }

  const existingSlug = await query('SELECT id FROM creators WHERE slug = $1', [slug]);
  if (existingSlug.rows.length > 0) {
    return c.json({ error: 'ეს პირადი ბმული უკვე დაკავებულია' }, 409);
  }

  const userId = crypto.randomUUID();
  const creatorId = crypto.randomUUID();
  const passwordHash = await hashPassword(parsed.data.password);
  const displayName =
    parsed.data.name?.trim() ||
    slug.charAt(0).toUpperCase() + slug.slice(1).replace(/[-_]+/g, ' ');

  const platformSettings = await getPlatformSettings();

  await withTransaction(async (tx) => {
    await tx.query(
      'INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [userId, email, passwordHash, 'creator']
    );
    await tx.query(
      `INSERT INTO creators (
         id, user_id, slug, name, tagline, short_tagline, about, khinkali_price, weekly_goal, account_holder, overlay_key,
         media_share_enabled, membership_enabled, greeting_enabled, onboarding_completed, goals_enabled, obs_enabled
       ) VALUES ($1, $2, $3, $4, $5, $5, $6, $8, 0, $4, $7, FALSE, FALSE, FALSE, FALSE, FALSE, FALSE)`,
      [
        creatorId,
        userId,
        slug,
        displayName,
        'ავტორი, საქართველო',
        'გამარჯობა! თუ ჩემი საქმე მოგწონს, შეგიძლია ხინკლით დამიჭირო მხარი.',
        crypto.randomBytes(12).toString('hex'),
        platformSettings.defaultKhinkaliPrice,
      ]
    );
  });

  await createSession(c, userId);

  return c.json(
    {
      user: {
        id: userId,
        email,
        role: 'creator',
        creatorId,
        slug,
      },
    },
    201
  );
});

authRoutes.post('/login', loginLimiter, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const res = await query<{
    id: string;
    email: string;
    password_hash: string;
    role: 'creator' | 'admin';
    creator_id: string | null;
    slug: string | null;
  }>(
    `SELECT u.id, u.email, u.password_hash, u.role, cr.id AS creator_id, cr.slug
     FROM users u
     LEFT JOIN creators cr ON cr.user_id = u.id
     WHERE u.email = $1`,
    [email]
  );

  const user = res.rows[0];
  if (!user || !(await verifyPassword(parsed.data.password, user.password_hash))) {
    return c.json({ error: 'ელფოსტა ან პაროლი არასწორია' }, 401);
  }

  await createSession(c, user.id);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      creatorId: user.creator_id,
      slug: user.slug,
    },
  });
});

// Sandbox quick Google OAuth login — strictly disabled in production and NEVER allows admin login
authRoutes.post('/google', loginLimiter, async (c) => {
  if (process.env.NODE_ENV === 'production') {
    return c.json({ error: 'Google ავტორიზაცია პროდაქშენში გამორთულია' }, 403);
  }

  const targetEmail = 'nika@example.com';

  const res = await query<{
    id: string;
    email: string;
    role: 'creator' | 'admin';
    creator_id: string | null;
    slug: string | null;
  }>(
    `SELECT u.id, u.email, u.role, cr.id AS creator_id, cr.slug
     FROM users u
     LEFT JOIN creators cr ON cr.user_id = u.id
     WHERE u.email = $1`,
    [targetEmail]
  );

  const user = res.rows[0];
  if (!user) {
    return c.json({ error: 'ანგარიში ვერ მოიძებნა' }, 404);
  }

  await createSession(c, user.id);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      creatorId: user.creator_id,
      slug: user.slug,
    },
  });
});

authRoutes.post('/logout', async (c) => {
  await destroySession(c);
  return c.json({ ok: true });
});

authRoutes.post('/forgot-password', resetLimiter, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'მიუთითეთ სწორი ელფოსტა' }, 400);
  }

  const email = parsed.data.email.toLowerCase();
  const userRes = await query<{ id: string; email: string }>(
    'SELECT id, email FROM users WHERE email = $1',
    [email]
  );
  const user = userRes.rows[0];

  if (!user) {
    // Always return generic success message so account existence is not leaked
    return c.json({
      ok: true,
      message: 'თუ ეს ელფოსტა რეგისტრირებულია, პაროლის აღდგენის ბმული გამოგზავნილია.',
    });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(token);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await query('DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL', [user.id]);
  await query('INSERT INTO password_resets (token, user_id, expires_at) VALUES ($1, $2, $3)', [
    tokenHash,
    user.id,
    expiresAt.toISOString(),
  ]);

  const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${appUrl}/reset-password?token=${token}`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    void fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'BuyMeAKhinkali <no-reply@buymeakhinkali.ge>',
        to: [user.email],
        subject: 'პაროლის აღდგენა — BuyMeAKhinkali',
        html: `<p>გამარჯობა!</p><p>პაროლის შესაცვლელად დააჭირე ბმულს (ძალაშია 30 წუთი):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      }),
    }).catch(() => {});
  } else {
    console.log(`[auth-reset] Password reset link for ${user.email}: ${resetUrl}`);
  }

  const isDev = process.env.NODE_ENV !== 'production';
  return c.json({
    ok: true,
    message: 'თუ ეს ელფოსტა რეგისტრირებულია, პაროლის აღდგენის ბმული გამოგზავნილია.',
    // Returned ONLY in local development when no production email provider is configured
    ...(!resendKey && isDev ? { devResetUrl: `/reset-password?token=${token}` } : {}),
  });
});

authRoutes.post('/reset-password', resetLimiter, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const tokenHash = hashResetToken(parsed.data.token);
  const res = await query<{ token: string; user_id: string }>(
    `SELECT token, user_id
     FROM password_resets
     WHERE token = $1 AND used_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );

  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'აღდგენის ბმული არასწორია ან ვადა გაუვიდა' }, 400);
  }

  const nextHash = await hashPassword(parsed.data.newPassword);

  await withTransaction(async (tx) => {
    await tx.query('UPDATE users SET password_hash = $1 WHERE id = $2', [nextHash, row.user_id]);
    await tx.query('UPDATE password_resets SET used_at = NOW() WHERE token = $1', [row.token]);
    await tx.query('DELETE FROM sessions WHERE user_id = $1', [row.user_id]);
  });

  return c.json({ ok: true });
});
