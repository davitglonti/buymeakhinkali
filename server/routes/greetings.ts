import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { query } from '../db';
import { getSessionUser, requireAuth } from '../auth';
import { autoConfirmExpiredGreetings, formatGeorgianDate, type CreatorRow } from '../ledger';
import { applyClubDiscount, getClubTierLevel, getGreetingDiscountPct } from '../../src/utils/clubTier';
import {
  greetingDeliverUrlSchema,
  greetingOrderSchema,
  greetingRejectSchema,
  greetingSettingsSchema,
} from '../validation';
import { sendTelegramDonationNotice } from '../telegram';
import { rateLimit } from '../rateLimit';
import type { AppEnv } from '../types';

export const greetingRoutes = new Hono<AppEnv>();

const greetingActionLimiter = rateLimit({ key: 'greeting-action', max: 20, windowMs: 15 * 60 * 1000 });
const greetingReadLimiter = rateLimit({ key: 'greeting-read', max: 60, windowMs: 15 * 60 * 1000 });

interface GreetingRow {
  id: string;
  code: string;
  creator_id: string;
  occasion: string;
  recipient_name: string;
  buyer_name: string;
  buyer_contact: string;
  instructions: string;
  is_rush: boolean;
  amount_gel: number;
  status: 'pending' | 'delivered' | 'confirmed' | 'disputed' | 'rejected';
  video_url: string;
  creator_note: string;
  reject_reason: string;
  dispute_reason: string;
  created_at: string;
  delivered_at: string | null;
  auto_confirm_at: string | null;
  confirmed_at: string | null;
}

function serializeGreeting(g: GreetingRow) {
  return {
    id: g.id,
    code: g.code,
    occasion: g.occasion,
    recipientName: g.recipient_name,
    buyerName: g.buyer_name,
    buyerContact: g.buyer_contact,
    instructions: g.instructions,
    isRush: Boolean(g.is_rush),
    amountGel: g.amount_gel,
    status: g.status,
    videoUrl: g.video_url || '',
    creatorNote: g.creator_note || '',
    rejectReason: g.reject_reason || '',
    disputeReason: g.dispute_reason || '',
    createdAt: formatGeorgianDate(g.created_at),
    deliveredAt: g.delivered_at ? formatGeorgianDate(g.delivered_at) : null,
    autoConfirmAt: g.auto_confirm_at ? new Date(g.auto_confirm_at).toISOString() : null,
    confirmedAt: g.confirmed_at ? formatGeorgianDate(g.confirmed_at) : null,
  };
}

// Public: Order a personalized video greeting ("სადღეგრძელო")
greetingRoutes.post('/creators/:slug/greetings', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const body = await c.req.json().catch(() => null);
  const parsed = greetingOrderSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.suspended) {
    return c.json({ error: 'ეს გვერდი დროებით შეჩერებულია' }, 403);
  }
  if (creator.greeting_enabled === false) {
    return c.json({ error: 'ეს ავტორი დროებით არ იღებს სადღეგრძელოს შეკვეთებს' }, 400);
  }

  const basePrice = Math.max(5, creator.greeting_price_gel ?? 50);
  const rushAllowed = creator.greeting_rush_enabled !== false;
  const isRush = Boolean(parsed.data.isRush && rushAllowed);
  const baseAmountGel = isRush ? Math.round(basePrice * 1.5) : basePrice;
  const turnaroundDays = isRush ? 1 : Math.max(1, creator.greeting_turnaround_days ?? 3);

  const sessionUser = await getSessionUser(c).catch(() => null);
  let clubLevel: 'bronze' | 'silver' | 'gold' | null = null;
  if (sessionUser?.email) {
    const memRes = await query<{ tier_id: string; tier_title: string; monthly_gel: number }>(
      `SELECT tier_id, tier_title, monthly_gel
       FROM memberships
       WHERE creator_id = $1 AND status = 'active' AND LOWER(member_email) = LOWER($2)
       ORDER BY monthly_gel DESC
       LIMIT 1`,
      [creator.id, sessionUser.email]
    );
    const mem = memRes.rows[0];
    if (mem) {
      clubLevel = getClubTierLevel({
        tierId: mem.tier_id,
        tierTitle: mem.tier_title,
        monthlyGel: mem.monthly_gel,
        isClubMember: true,
      });
    }
  }
  const discountPct = getGreetingDiscountPct(clubLevel);
  const amountGel = applyClubDiscount(baseAmountGel, clubLevel);

  const id = crypto.randomUUID();
  const code = crypto.randomBytes(4).toString('hex');

  await query(
    `INSERT INTO greetings (
       id, code, creator_id, occasion, recipient_name, buyer_name, buyer_contact,
       instructions, is_rush, amount_gel, status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')`,
    [
      id,
      code,
      creator.id,
      parsed.data.occasion,
      parsed.data.recipientName,
      parsed.data.buyerName,
      parsed.data.buyerContact,
      parsed.data.instructions,
      isRush,
      amountGel,
    ]
  );

  // Notify creator on Telegram if connected
  if (creator.telegram_chat_id) {
    void sendTelegramDonationNotice({
      chatId: creator.telegram_chat_id,
      creatorName: creator.name,
      supporterName: parsed.data.buyerName,
      khinkaliCount: Math.max(1, Math.round(amountGel / Math.max(1, creator.khinkali_price))),
      amountGel,
      message: `🥂 ახალი სადღეგრძელო (${parsed.data.occasion}) — ვისთვის: ${parsed.data.recipientName}. ${parsed.data.instructions}`,
      tierLabel: isRush ? '🥂 სადღეგრძელო ⚡ 24სთ' : '🥂 სადღეგრძელო',
    });
  }

  return c.json(
    {
      id,
      code,
      giftPath: `/g/${code}`,
      amountGel,
      baseAmountGel,
      discountPct,
      isRush,
      turnaroundDays,
      occasion: parsed.data.occasion,
      recipientName: parsed.data.recipientName,
      buyerName: parsed.data.buyerName,
      creatorName: creator.name,
      creatorShortName: creator.name.trim().split(' ')[0] || creator.name,
      creatorSlug: creator.slug,
    },
    201
  );
});

// Public: Gift page (/g/:code)
greetingRoutes.get('/greetings/:code', greetingReadLimiter, async (c) => {
  await autoConfirmExpiredGreetings();
  const code = (c.req.param('code') || '').trim().toLowerCase();
  const res = await query<
    GreetingRow & {
      creator_name: string;
      creator_slug: string;
      creator_avatar_url: string | null;
      creator_tagline: string;
      creator_verified: boolean;
      creator_turnaround_days: number;
    }
  >(
    `SELECT g.*,
            c.name AS creator_name,
            c.slug AS creator_slug,
            c.avatar_url AS creator_avatar_url,
            c.tagline AS creator_tagline,
            c.verified AS creator_verified,
            c.greeting_turnaround_days AS creator_turnaround_days
     FROM greetings g
     JOIN creators c ON c.id = g.creator_id
     WHERE g.code = $1`,
    [code]
  );

  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'სადღეგრძელო ვერ მოიძებნა' }, 404);
  }

  const trimmedName = row.creator_name.trim();
  return c.json({
    greeting: {
      id: row.id,
      code: row.code,
      occasion: row.occasion,
      recipientName: row.recipient_name,
      buyerName: row.buyer_name,
      instructions: row.instructions,
      isRush: Boolean(row.is_rush),
      amountGel: row.amount_gel,
      status: row.status,
      videoUrl:
        row.status === 'delivered' || row.status === 'confirmed' || row.status === 'disputed'
          ? row.video_url
          : '',
      creatorNote: row.creator_note || '',
      rejectReason: row.status === 'rejected' ? row.reject_reason : '',
      disputeReason: row.status === 'disputed' ? row.dispute_reason : '',
      turnaroundDays: row.is_rush ? 1 : row.creator_turnaround_days ?? 3,
      createdAt: formatGeorgianDate(row.created_at),
      deliveredAt: row.delivered_at ? formatGeorgianDate(row.delivered_at) : null,
      autoConfirmAt: row.auto_confirm_at ? new Date(row.auto_confirm_at).toISOString() : null,
      confirmedAt: row.confirmed_at ? formatGeorgianDate(row.confirmed_at) : null,
    },
    creator: {
      name: row.creator_name,
      shortName: trimmedName.split(' ')[0] || trimmedName,
      initial: trimmedName[0] || 'ნ',
      slug: row.creator_slug,
      avatarUrl: row.creator_avatar_url,
      tagline: row.creator_tagline,
      verified: Boolean(row.creator_verified),
    },
  });
});

// Public: Buyer/recipient confirms delivery of video -> releases Escrow funds immediately
greetingRoutes.post('/greetings/:code/confirm', greetingActionLimiter, async (c) => {
  await autoConfirmExpiredGreetings();
  const code = (c.req.param('code') || '').trim().toLowerCase();

  const existingRes = await query<GreetingRow>('SELECT * FROM greetings WHERE code = $1', [code]);
  const existing = existingRes.rows[0];
  if (!existing) {
    return c.json({ error: 'სადღეგრძელო ვერ მოიძებნა' }, 404);
  }
  if (existing.status === 'confirmed') {
    return c.json({ ok: true, status: 'confirmed' });
  }
  if (existing.status !== 'delivered') {
    return c.json({ error: 'დადასტურება შესაძლებელია მხოლოდ გაგზავნილ ვიდეოზე' }, 400);
  }

  await query(
    `UPDATE greetings
     SET status = 'confirmed',
         confirmed_at = NOW()
     WHERE id = $1 AND status = 'delivered'`,
    [existing.id]
  );

  return c.json({ ok: true, status: 'confirmed' });
});

// Public: Buyer/recipient disputes delivered video (pauses 12h auto-confirm)
greetingRoutes.post('/greetings/:code/dispute', greetingActionLimiter, async (c) => {
  await autoConfirmExpiredGreetings();
  const code = (c.req.param('code') || '').trim().toLowerCase();
  const body = await c.req.json().catch(() => ({}));
  const parsed = greetingRejectSchema.safeParse(body);
  const reason =
    parsed.success && parsed.data.reason.trim()
      ? parsed.data.reason.trim()
      : 'მიმღებმა მიუთითა პრობლემა ვიდეოსთან დაკავშირებით.';

  const updated = await query<GreetingRow>(
    `UPDATE greetings
     SET status = 'disputed',
         dispute_reason = $1
     WHERE code = $2 AND status = 'delivered'
     RETURNING id`,
    [reason, code]
  );

  if (updated.rows.length === 0) {
    return c.json({ error: 'გასაჩივრება შესაძლებელია მხოლოდ 12-საათიანი დადასტურების ფანჯარაში' }, 400);
  }

  return c.json({ ok: true, status: 'disputed' });
});

// Authenticated creator endpoints for managing greetings
greetingRoutes.get('/me/greetings', requireAuth, async (c) => {
  await autoConfirmExpiredGreetings();
  const user = c.get('user');
  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [user.id]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორის პროფილი ვერ მოიძებნა' }, 404);
  }

  const listRes = await query<GreetingRow>(
    `SELECT * FROM greetings
     WHERE creator_id = $1
     ORDER BY CASE
                WHEN status = 'pending' THEN 0
                WHEN status = 'delivered' THEN 1
                WHEN status = 'disputed' THEN 2
                WHEN status = 'confirmed' THEN 3
                ELSE 4
              END,
              is_rush DESC,
              created_at DESC
     LIMIT 100`,
    [creator.id]
  );

  const items = listRes.rows.map(serializeGreeting);
  const pendingItems = listRes.rows.filter((g) => g.status === 'pending');
  const awaitingConfirmItems = listRes.rows.filter((g) => g.status === 'delivered');
  const escrowItems = listRes.rows.filter(
    (g) => g.status === 'pending' || g.status === 'delivered' || g.status === 'disputed'
  );
  const confirmedItems = listRes.rows.filter((g) => g.status === 'confirmed');

  return c.json({
    settings: {
      greetingEnabled: creator.greeting_enabled !== false,
      greetingPriceGel: creator.greeting_price_gel ?? 50,
      greetingTurnaroundDays: creator.greeting_turnaround_days ?? 3,
      greetingRushEnabled: creator.greeting_rush_enabled !== false,
    },
    summary: {
      pendingCount: pendingItems.length,
      awaitingConfirmCount: awaitingConfirmItems.length,
      pendingEscrowGel: escrowItems.reduce((sum, g) => sum + g.amount_gel, 0),
      deliveredCount: confirmedItems.length,
      deliveredGel: confirmedItems.reduce((sum, g) => sum + g.amount_gel, 0),
    },
    greetings: items,
  });
});

greetingRoutes.put('/me/greetings/settings', requireAuth, async (c) => {
  const user = c.get('user');
  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [user.id]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორის პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = greetingSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  await query(
    `UPDATE creators
     SET greeting_enabled = $1,
         greeting_price_gel = $2,
         greeting_turnaround_days = $3,
         greeting_rush_enabled = $4,
         updated_at = NOW()
     WHERE id = $5`,
    [
      parsed.data.greetingEnabled,
      parsed.data.greetingPriceGel,
      parsed.data.greetingTurnaroundDays,
      parsed.data.greetingRushEnabled,
      creator.id,
    ]
  );

  return c.json({ ok: true, settings: parsed.data });
});

greetingRoutes.post('/me/greetings/:id/deliver', requireAuth, async (c) => {
  const user = c.get('user');
  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [user.id]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორის პროფილი ვერ მოიძებნა' }, 404);
  }

  const greetingId = c.req.param('id');
  const existingRes = await query<GreetingRow>(
    'SELECT * FROM greetings WHERE id = $1 AND creator_id = $2',
    [greetingId, creator.id]
  );
  const existing = existingRes.rows[0];
  if (!existing) {
    return c.json({ error: 'შეკვეთა ვერ მოიძებნა' }, 404);
  }
  if (existing.status === 'rejected') {
    return c.json({ error: 'უარყოფილ შეკვეთაზე ვიდეოს ატვირთვა შეუძლებელია' }, 400);
  }

  const contentType = c.req.header('content-type') || '';
  let videoUrl = '';
  let creatorNote = '';

  if (contentType.includes('multipart/form-data')) {
    const body = await c.req.parseBody();
    const file = body['video'];
    creatorNote = typeof body['creatorNote'] === 'string' ? body['creatorNote'].trim().slice(0, 300) : '';

    if (!(file instanceof File)) {
      return c.json({ error: 'აირჩიეთ ვიდეო ფაილი (MP4, WebM ან MOV)' }, 400);
    }

    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({ error: 'დაშვებულია მხოლოდ MP4, WebM ან MOV ვიდეო' }, 400);
    }
    if (file.size > 80 * 1024 * 1024) {
      return c.json({ error: 'ვიდეო არ უნდა აღემატებოდეს 80MB-ს' }, 400);
    }

    const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
    const uploadsDir = path.resolve(process.cwd(), 'uploads', 'greetings');
    fs.mkdirSync(uploadsDir, { recursive: true });

    const filename = `${existing.code}-${Date.now()}.${ext}`;
    const fullPath = path.join(uploadsDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(fullPath, buffer);
    videoUrl = `/uploads/greetings/${filename}`;
  } else {
    const body = await c.req.json().catch(() => null);
    const parsed = greetingDeliverUrlSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი ბმული' }, 400);
    }
    videoUrl = parsed.data.videoUrl;
    creatorNote = parsed.data.creatorNote;
  }

  const updatedRes = await query<GreetingRow>(
    `UPDATE greetings
     SET status = 'delivered',
         video_url = $1,
         creator_note = $2,
         delivered_at = NOW(),
         auto_confirm_at = NOW() + INTERVAL '12 hours'
     WHERE id = $3 AND creator_id = $4
     RETURNING *`,
    [videoUrl, creatorNote, existing.id, creator.id]
  );

  return c.json({
    ok: true,
    greeting: serializeGreeting(updatedRes.rows[0]),
    giftPath: `/g/${existing.code}`,
  });
});

greetingRoutes.post('/me/greetings/:id/reject', requireAuth, async (c) => {
  const user = c.get('user');
  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [user.id]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორის პროფილი ვერ მოიძებნა' }, 404);
  }

  const greetingId = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const parsed = greetingRejectSchema.safeParse(body);
  const reason = parsed.success ? parsed.data.reason : '';

  const updatedRes = await query<GreetingRow>(
    `UPDATE greetings
     SET status = 'rejected',
         reject_reason = $1
     WHERE id = $2 AND creator_id = $3 AND status = 'pending'
     RETURNING *`,
    [reason || 'ავტორმა შეკვეთა ვერ მიიღო — თანხა დაგიბრუნდებათ.', greetingId, creator.id]
  );

  if (updatedRes.rows.length === 0) {
    return c.json({ error: 'მოლოდინში მყოფი შეკვეთა ვერ მოიძებნა' }, 404);
  }

  return c.json({ ok: true, greeting: serializeGreeting(updatedRes.rows[0]) });
});
