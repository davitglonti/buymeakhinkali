import { Hono } from 'hono';
import { query } from '../db';
import { computeCreatorStats, serializeCreator, type CreatorRow } from '../ledger';
import type { AppEnv } from '../types';

export const creatorRoutes = new Hono<AppEnv>();

// Public directory of creators: returns both topCreators and newestCreators
creatorRoutes.get('/', async (c) => {
  const res = await query<CreatorRow & { created_at: string }>(
    `SELECT * FROM creators WHERE suspended = FALSE ORDER BY created_at DESC LIMIT 50`
  );

  const enriched = await Promise.all(
    res.rows.map(async (row) => {
      const stats = await computeCreatorStats(row);
      return {
        ...serializeCreator(row, stats),
        monthlyKhinkali: stats.monthlyKhinkali,
        totalReceivedGel: stats.totalReceivedGel,
        createdAt: row.created_at,
      };
    })
  );

  const newestCreators = [...enriched];
  const topCreators = [...enriched].sort(
    (a, b) => b.monthlyKhinkali - a.monthlyKhinkali || b.totalReceivedGel - a.totalReceivedGel
  );

  return c.json({
    creators: topCreators,
    topCreators,
    newestCreators,
  });
});

creatorRoutes.get('/:slug', async (c) => {
  const slug = c.req.param('slug').toLowerCase();

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator || creator.suspended) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }

  const stats = await computeCreatorStats(creator);

  const supportsRes = await query<{
    id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    is_club_member: boolean;
    creator_reply: string;
    created_at: string;
  }>(
    `SELECT id, supporter_name, khinkali_count, amount_gel, message, tier_label,
            is_club_member, creator_reply, created_at
     FROM supports
     WHERE creator_id = $1 AND payment_status = 'paid' AND hidden = FALSE
     ORDER BY paid_at DESC NULLS LAST, created_at DESC
     LIMIT 20`,
    [creator.id]
  );

  const membersRes = await query<{
    id: string;
    member_name: string;
    tier_title: string;
    monthly_gel: number;
    created_at: string;
  }>(
    `SELECT id, member_name, tier_title, monthly_gel, created_at
     FROM memberships
     WHERE creator_id = $1 AND status = 'active'
     ORDER BY created_at DESC
     LIMIT 20`,
    [creator.id]
  );

  const topDonorsRes = await query<{
    supporter_name: string;
    total_khinkali: string;
    total_gel: string;
    donations_count: string;
  }>(
    `SELECT
       supporter_name,
       SUM(khinkali_count)::text AS total_khinkali,
       SUM(amount_gel)::text AS total_gel,
       COUNT(*)::text AS donations_count
     FROM supports
     WHERE creator_id = $1 AND payment_status = 'paid' AND hidden = FALSE
     GROUP BY supporter_name
     ORDER BY SUM(khinkali_count) DESC, SUM(amount_gel) DESC
     LIMIT 5`,
    [creator.id]
  );

  return c.json({
    creator: serializeCreator(creator, stats),
    supporters: supportsRes.rows.map((s) => ({
      id: s.id,
      name: s.supporter_name,
      count: s.khinkali_count,
      amountGel: s.amount_gel,
      message: s.message,
      tierLabel: s.tier_label || '',
      isClubMember: Boolean(s.is_club_member),
      creatorReply: s.creator_reply || '',
      status: 'გადახდილი' as const,
      createdAt: s.created_at,
    })),
    members: membersRes.rows.map((m) => ({
      id: m.id,
      name: m.member_name,
      tierTitle: m.tier_title,
      monthlyGel: m.monthly_gel,
      createdAt: m.created_at,
    })),
    topDonors: topDonorsRes.rows.map((d) => ({
      name: d.supporter_name,
      totalKhinkali: Number(d.total_khinkali),
      totalGel: Number(d.total_gel),
      donationsCount: Number(d.donations_count),
    })),
  });
});
