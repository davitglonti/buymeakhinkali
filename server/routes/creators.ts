import { Hono } from 'hono';
import { query } from '../db';
import {
  autoConfirmExpiredGreetings,
  computeCreatorStats,
  computeTopDonors,
  getTbilisiWeekStartIso,
  serializeCreator,
  type CreatorRow,
} from '../ledger';
import { listCreatorGoals, listPublicGoalWall } from '../goals';
import { getSessionUser } from '../auth';
import { CLUB_TIER_META, getClubTierLevel } from '../../src/utils/clubTier';
import type { AppEnv } from '../types';

export const creatorRoutes = new Hono<AppEnv>();

// Public Goal Wall (Kisa.ge style)
creatorRoutes.get('/goals/wall', async (c) => {
  const goals = await listPublicGoalWall(80);
  return c.json({ goals });
});

// Public directory of creators: returns both topCreators and newestCreators
creatorRoutes.get('/', async (c) => {
  await autoConfirmExpiredGreetings();
  const res = await query<CreatorRow & { created_at: string }>(
    `SELECT * FROM creators WHERE suspended = FALSE ORDER BY created_at DESC LIMIT 50`
  );

  const enriched = await Promise.all(
    res.rows.map(async (row) => {
      const [stats, activeGoals] = await Promise.all([
        computeCreatorStats(row, undefined, { skipAutoConfirm: true }),
        listCreatorGoals(row.id, { includeInactive: false }),
      ]);
      const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
      return {
        ...serializeCreator(row, stats),
        primaryGoal,
        activeGoalsCount: activeGoals.length,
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
  const liveCount = enriched.filter((c) => c.isLive).length;

  return c.json({
    creators: topCreators,
    topCreators,
    newestCreators,
    liveCount,
  });
});

creatorRoutes.get('/:slug', async (c) => {
  const slug = c.req.param('slug').toLowerCase();

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator || creator.suspended) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }

  const [stats, sessionUser] = await Promise.all([
    computeCreatorStats(creator),
    getSessionUser(c).catch(() => null),
  ]);

  const supportsRes = await query<{
    id: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    tier_label: string;
    gif_url: string;
    is_club_member: boolean;
    creator_reply: string;
    created_at: string;
  }>(
    `SELECT id, supporter_name, khinkali_count, amount_gel, message, tier_label, gif_url,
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
    tier_id: string;
    tier_title: string;
    monthly_gel: number;
    created_at: string;
  }>(
    `SELECT id, member_name, tier_id, tier_title, monthly_gel, created_at
     FROM memberships
     WHERE creator_id = $1 AND status = 'active'
     ORDER BY monthly_gel DESC, created_at DESC
     LIMIT 20`,
    [creator.id]
  );

  let myClubTier: {
    membershipId: string;
    tierId: string;
    level: 'bronze' | 'silver' | 'gold';
    tierTitle: string;
    monthlyGel: number;
    greetingDiscountPct: number;
    qeifiPriority: number;
  } | null = null;

  if (sessionUser?.email) {
    const myMemRes = await query<{
      id: string;
      tier_id: string;
      tier_title: string;
      monthly_gel: number;
    }>(
      `SELECT id, tier_id, tier_title, monthly_gel
       FROM memberships
       WHERE creator_id = $1 AND status = 'active' AND LOWER(member_email) = LOWER($2)
       ORDER BY monthly_gel DESC, created_at DESC
       LIMIT 1`,
      [creator.id, sessionUser.email]
    );
    const mem = myMemRes.rows[0];
    if (mem) {
      const level =
        getClubTierLevel({
          tierId: mem.tier_id,
          tierTitle: mem.tier_title,
          monthlyGel: mem.monthly_gel,
          isClubMember: true,
        }) || 'bronze';
      myClubTier = {
        membershipId: mem.id,
        tierId: mem.tier_id,
        level,
        tierTitle: mem.tier_title,
        monthlyGel: mem.monthly_gel,
        greetingDiscountPct: CLUB_TIER_META[level].greetingDiscountPct,
        qeifiPriority: CLUB_TIER_META[level].qeifiPriority,
      };
    }
  }

  const [topDonors, weeklyTopDonors, activeGoals] = await Promise.all([
    computeTopDonors(creator.id, { includeHidden: false, limit: 5 }),
    computeTopDonors(creator.id, {
      includeHidden: false,
      limit: 5,
      sinceIso: getTbilisiWeekStartIso(),
    }),
    listCreatorGoals(creator.id, { includeInactive: false }),
  ]);

  const tamadaRes = await query<{
    id: string;
    supporter_name: string;
    amount_gel: number;
    message: string;
    tier_label: string;
    created_at: string;
  }>(
    `SELECT id, supporter_name, amount_gel, message, tier_label, created_at
     FROM supports
     WHERE creator_id = $1
       AND payment_status = 'paid'
       AND hidden = FALSE
       AND (tier_label ILIKE '%თამად%' OR tier_label ILIKE '%tamada%' OR amount_gel >= 250)
     ORDER BY paid_at DESC NULLS LAST, created_at DESC
     LIMIT 1`,
    [creator.id]
  );

  const activeTamada = tamadaRes.rows[0]
    ? {
        id: tamadaRes.rows[0].id,
        name: tamadaRes.rows[0].supporter_name,
        amountGel: tamadaRes.rows[0].amount_gel,
        message: tamadaRes.rows[0].message,
        tierLabel: tamadaRes.rows[0].tier_label || 'თამადის სადღეგრძელო',
        createdAt: tamadaRes.rows[0].created_at,
      }
    : null;

  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;

  return c.json({
    creator: {
      ...serializeCreator(creator, stats),
      primaryGoal,
      activeGoalsCount: activeGoals.length,
    },
    goals: activeGoals,
    supporters: supportsRes.rows.map((s) => ({
      id: s.id,
      name: s.supporter_name,
      count: s.khinkali_count,
      amountGel: s.amount_gel,
      message: s.message,
      tierLabel: s.tier_label || '',
      gifUrl: s.gif_url || '',
      isClubMember: Boolean(s.is_club_member),
      creatorReply: s.creator_reply || '',
      status: 'გადახდილი' as const,
      createdAt: s.created_at,
    })),
    members: membersRes.rows.map((m) => ({
      id: m.id,
      name: m.member_name,
      tierId: m.tier_id,
      tierTitle: m.tier_title,
      monthlyGel: m.monthly_gel,
      createdAt: m.created_at,
    })),
    topDonors,
    weeklyTopDonors,
    activeTamada,
    myClubTier,
  });
});
