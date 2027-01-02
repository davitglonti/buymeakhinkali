import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query } from '../../db';
import { formatGeorgianDate } from '../../ledger';
import { rateLimit } from '../../rateLimit';
import type { AppEnv } from '../../types';

export const receiptRoutes = new Hono<AppEnv>();
const receiptReadLimiter = rateLimit({ key: 'receipt-read', max: 60, windowMs: 15 * 60 * 1000 });

export function generateReceiptCode(): string {
  return crypto.randomBytes(6).toString('base64url');
}

// Public shareable receipt / gift card for a single paid support
receiptRoutes.get('/receipts/:code', receiptReadLimiter, async (c) => {
  const code = (c.req.param('code') || '').trim();
  if (!code || !/^[A-Za-z0-9_-]{6,32}$/.test(code)) {
    return c.json({ error: 'ქვითარი ვერ მოიძებნა' }, 404);
  }

  const res = await query<{
    receipt_code: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    tier_label: string;
    message: string;
    is_club_member: boolean;
    paid_at: string;
    creator_name: string;
    creator_slug: string;
    creator_avatar_url: string | null;
    creator_verified: boolean;
    reward_title: string;
    reward_url: string;
    reward_min_khinkali: number;
  }>(
    `SELECT s.receipt_code,
            s.supporter_name,
            s.khinkali_count,
            s.amount_gel,
            s.tier_label,
            s.message,
            s.is_club_member,
            COALESCE(s.paid_at, s.created_at) AS paid_at,
            cr.name AS creator_name,
            cr.slug AS creator_slug,
            cr.avatar_url AS creator_avatar_url,
            cr.verified AS creator_verified,
            cr.reward_title,
            cr.reward_url,
            cr.reward_min_khinkali
     FROM supports s
     JOIN creators cr ON cr.id = s.creator_id
     WHERE s.receipt_code = $1 AND s.payment_status = 'paid'
     LIMIT 1`,
    [code]
  );

  const row = res.rows[0];
  if (!row) {
    return c.json({ error: 'ქვითარი ვერ მოიძებნა' }, 404);
  }

  const unlockedReward =
    row.reward_title &&
    row.reward_url &&
    (row.is_club_member || row.khinkali_count >= (row.reward_min_khinkali || 1))
      ? { title: row.reward_title, url: row.reward_url }
      : null;

  return c.json({
    receipt: {
      receiptCode: row.receipt_code,
      supporterName: row.supporter_name === 'ანონიმური' ? 'მეგობარო' : row.supporter_name,
      khinkaliCount: row.khinkali_count,
      amountGel: row.amount_gel,
      tierLabel: row.tier_label || '',
      message: row.message || '',
      isClubMember: Boolean(row.is_club_member),
      date: formatGeorgianDate(row.paid_at),
      createdAt: row.paid_at,
      creatorName: row.creator_name,
      creatorShortName: row.creator_name.split(' ')[0] || row.creator_name,
      creatorSlug: row.creator_slug,
      creatorAvatarUrl: row.creator_avatar_url,
      creatorVerified: Boolean(row.creator_verified),
      unlockedReward,
    },
  });
});
