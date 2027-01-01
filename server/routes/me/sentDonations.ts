import { Hono } from 'hono';
import { query } from '../../db';
import { formatGeorgianDate } from '../../ledger';
import type { AppEnv } from '../../types';

export const sentDonationsRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Sent Donations & Memberships (My Donations / "გაცემული თანხები")
// ---------------------------------------------------------------------------

sentDonationsRoutes.get('/sent-donations', async (c) => {
  const user = c.get('user');

  const [donationsRes, membershipsRes] = await Promise.all([
    query<{
      id: string;
      creator_id: string;
      creator_name: string;
      creator_slug: string;
      creator_avatar_url: string | null;
      creator_verified: boolean;
      khinkali_count: number;
      amount_gel: number;
      message: string;
      tier_label: string;
      gif_url: string;
      is_club_member: boolean;
      creator_reply: string;
      receipt_code: string | null;
      created_at: string;
    }>(
      `SELECT s.id,
              s.creator_id,
              cr.name AS creator_name,
              cr.slug AS creator_slug,
              cr.avatar_url AS creator_avatar_url,
              cr.verified AS creator_verified,
              s.khinkali_count,
              s.amount_gel,
              s.message,
              s.tier_label,
              s.gif_url,
              s.is_club_member,
              s.creator_reply,
              s.receipt_code,
              COALESCE(s.paid_at, s.created_at) AS created_at
       FROM supports s
       JOIN creators cr ON cr.id = s.creator_id
       WHERE s.supporter_user_id = $1 AND s.payment_status = 'paid'
       ORDER BY COALESCE(s.paid_at, s.created_at) DESC
       LIMIT 100`,
      [user.id]
    ),
    query<{
      id: string;
      creator_name: string;
      creator_slug: string;
      creator_avatar_url: string | null;
      tier_id: string;
      tier_title: string;
      monthly_gel: number;
      status: 'active' | 'cancelled';
      created_at: string;
    }>(
      `SELECT m.id,
              cr.name AS creator_name,
              cr.slug AS creator_slug,
              cr.avatar_url AS creator_avatar_url,
              m.tier_id,
              m.tier_title,
              m.monthly_gel,
              m.status,
              m.created_at
       FROM memberships m
       JOIN creators cr ON cr.id = m.creator_id
       WHERE LOWER(m.member_email) = LOWER($1)
       ORDER BY m.created_at DESC
       LIMIT 50`,
      [user.email]
    ),
  ]);

  let totalGel = 0;
  let khinkaliCount = 0;
  const uniqueCreators = new Set<string>();

  const donations = donationsRes.rows.map((r) => {
    totalGel += Number(r.amount_gel) || 0;
    khinkaliCount += Number(r.khinkali_count) || 0;
    uniqueCreators.add(r.creator_id);
    return {
      id: r.id,
      creatorName: r.creator_name,
      creatorSlug: r.creator_slug,
      creatorAvatarUrl: r.creator_avatar_url,
      creatorVerified: Boolean(r.creator_verified),
      khinkaliCount: r.khinkali_count,
      amountGel: r.amount_gel,
      message: r.message,
      tierLabel: r.tier_label || '',
      gifUrl: r.gif_url || '',
      isClubMember: Boolean(r.is_club_member),
      creatorReply: r.creator_reply || '',
      receiptCode: r.receipt_code || '',
      date: formatGeorgianDate(r.created_at),
      createdAt: r.created_at,
    };
  });

  const memberships = membershipsRes.rows.map((m) => ({
    id: m.id,
    creatorName: m.creator_name,
    creatorSlug: m.creator_slug,
    creatorAvatarUrl: m.creator_avatar_url,
    tierId: m.tier_id,
    tierTitle: m.tier_title,
    monthlyGel: m.monthly_gel,
    status: m.status,
    date: formatGeorgianDate(m.created_at),
  }));

  return c.json({
    totals: {
      totalGel,
      donationsCount: donations.length,
      uniqueCreatorsCount: uniqueCreators.size,
      khinkaliCount,
      activeMembershipsCount: memberships.filter((m) => m.status === 'active').length,
    },
    donations,
    memberships,
  });
});
