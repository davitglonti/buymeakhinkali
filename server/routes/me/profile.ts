import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { query, withTransaction } from '../../db';
import { createSession, hashPassword, verifyPassword } from '../../auth';
import { computeCreatorStats, serializeCreator, type CreatorRow } from '../../ledger';
import { rateLimit } from '../../rateLimit';
import { MAX_AVATAR_BYTES, sanitizeAvatarImage } from '../../uploadSecurity';
import { checkCreatorLiveNow } from '../../liveStatus';
import {
  bankDetailsSchema,
  normalizeSlug,
  passwordChangeSchema,
  profileUpdateSchema,
  RESERVED_SLUGS,
  settingsUpdateSchema,
} from '../../validation';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const profileRoutes = new Hono<AppEnv>();

const passwordChangeLimiter = rateLimit({ key: 'me-password', max: 8, windowMs: 15 * 60 * 1000 });
const avatarUploadLimiter = rateLimit({ key: 'me-avatar', max: 15, windowMs: 15 * 60 * 1000 });

profileRoutes.patch('/profile', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const shortTagline = parsed.data.tagline.split(',')[0]?.trim()
    ? parsed.data.tagline
    : parsed.data.tagline;

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET name = $1,
         tagline = $2,
         short_tagline = $3,
         about = $4,
         khinkali_price = $5,
         min_donation_gel = COALESCE($6, min_donation_gel),
         updated_at = NOW()
     WHERE user_id = $7
     RETURNING *`,
    [
      parsed.data.name,
      parsed.data.tagline,
      shortTagline,
      parsed.data.about,
      parsed.data.khinkaliPrice,
      parsed.data.minDonationGel ?? null,
      user.id,
    ]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(updated);
  return c.json({ creator: serializeCreator(updated, stats) });
});

profileRoutes.post('/avatar', avatarUploadLimiter, async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const form = await c.req.formData().catch(() => null);
  const file = form?.get('avatar');
  if (!(file instanceof File)) {
    return c.json({ error: 'ფაილი არ არის არჩეული' }, 400);
  }
  if (file.size === 0) {
    return c.json({ error: 'ფაილი ცარიელია' }, 400);
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return c.json({ error: 'ფაილის ზომა არ უნდა აღემატებოდეს 5 MB-ს' }, 400);
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  let sanitized;
  try {
    sanitized = await sanitizeAvatarImage(rawBuffer);
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'FILE_TOO_LARGE') {
      return c.json({ error: 'ფაილის ზომა არ უნდა აღემატებოდეს 5 MB-ს' }, 400);
    }
    return c.json(
      { error: 'ფაილი არასწორი ან დაზიანებულია — დაშვებულია მხოლოდ PNG, JPG, WEBP ან GIF სურათი' },
      400
    );
  }

  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${sanitized.ext}`;
  const fullPath = path.join(uploadsDir, filename);
  fs.writeFileSync(fullPath, sanitized.buffer);

  const avatarUrl = `/uploads/${filename}`;
  await query('UPDATE creators SET avatar_url = $1, updated_at = NOW() WHERE id = $2', [
    avatarUrl,
    creator.id,
  ]);

  // Best-effort cleanup of the previous local avatar file
  if (creator.avatar_url && creator.avatar_url.startsWith('/uploads/')) {
    const prevName = path.basename(creator.avatar_url);
    const prevPath = path.join(uploadsDir, prevName);
    if (prevPath !== fullPath && prevPath.startsWith(uploadsDir + path.sep)) {
      fs.unlink(prevPath, () => {});
    }
  }

  return c.json({ avatarUrl });
});

profileRoutes.patch('/bank', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = bankDetailsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი რეკვიზიტები' }, 400);
  }

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET account_holder = $1,
         iban = $2,
         updated_at = NOW()
     WHERE user_id = $3
     RETURNING *`,
    [parsed.data.accountHolder, parsed.data.iban.toUpperCase(), user.id]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  return c.json({
    accountHolder: updated.account_holder,
    iban: updated.iban,
  });
});

profileRoutes.patch('/settings', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  const slug = normalizeSlug(parsed.data.slug);
  if (!slug || slug.length < 2 || RESERVED_SLUGS.has(slug)) {
    return c.json({ error: 'ეს პირადი ბმული მიუწვდომელია' }, 400);
  }

  const conflict = await query<{ id: string }>(
    'SELECT id FROM creators WHERE slug = $1 AND user_id <> $2',
    [slug, user.id]
  );
  if (conflict.rows.length > 0) {
    return c.json({ error: 'ეს პირადი ბმული უკვე დაკავებულია' }, 409);
  }

  const existingRes = await query<{ social_youtube: string; social_twitch: string }>(
    'SELECT social_youtube, social_twitch FROM creators WHERE user_id = $1 LIMIT 1',
    [user.id]
  );
  const prevYt = (existingRes.rows[0]?.social_youtube || '').trim();
  const prevTw = (existingRes.rows[0]?.social_twitch || '').trim();
  const nextYt = parsed.data.socialYoutube.trim();
  const nextTw = parsed.data.socialTwitch.trim();
  const ytChanged = prevYt !== nextYt;
  const twChanged = prevTw !== nextTw;

  const res = await query<CreatorRow>(
    `UPDATE creators
     SET slug = $1,
         weekly_goal = $2,
         goal_unit = $3,
         social_instagram = $4,
         social_youtube = $5,
         social_tiktok = $6,
         social_twitch = $7,
         youtube_channel_id = CASE WHEN $9 THEN '' ELSE youtube_channel_id END,
         updated_at = NOW()
     WHERE user_id = $8
     RETURNING *`,
    [
      slug,
      parsed.data.weeklyGoal,
      parsed.data.goalUnit || 'ხინკალი',
      parsed.data.socialInstagram,
      nextYt,
      parsed.data.socialTiktok,
      nextTw,
      user.id,
      ytChanged,
    ]
  );

  const updated = res.rows[0];
  if (!updated) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  if (ytChanged || twChanged) {
    void checkCreatorLiveNow(updated.id).catch(() => {});
  }

  const stats = await computeCreatorStats(updated);
  return c.json({ creator: serializeCreator(updated, stats) });
});

profileRoutes.post('/password', passwordChangeLimiter, async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = passwordChangeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const res = await query<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = $1',
    [user.id]
  );
  const row = res.rows[0];
  if (!row || !(await verifyPassword(parsed.data.currentPassword, row.password_hash))) {
    return c.json({ error: 'მიმდინარე პაროლი არასწორია' }, 400);
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await withTransaction(async (tx) => {
    await tx.query('UPDATE users SET password_hash = $1 WHERE id = $2', [nextHash, user.id]);
    await tx.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
  });
  await createSession(c, user.id);

  return c.json({ ok: true });
});
