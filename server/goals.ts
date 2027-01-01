import crypto from 'node:crypto';
import { query, type DbClient } from './db';
import { emitCreatorEvent } from './events';
import type { CreatorRow } from './ledger';

export type GoalTheme = 'classic' | 'dark' | 'gold' | 'minimal';

export type GoalRow = {
  id: string;
  creator_id: string;
  title: string;
  description?: string | null;
  target_amount: number;
  unit: string;
  theme: GoalTheme;
  starting_amount: number;
  is_primary: boolean;
  is_active: boolean;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export interface SerializedGoal {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  unit: string;
  theme: GoalTheme;
  startingAmount: number;
  isPrimary: boolean;
  isActive: boolean;
  progressPct: number;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface GoalWallItem extends SerializedGoal {
  creatorSlug: string;
  creatorName: string;
  creatorInitial: string;
  creatorAvatarUrl: string | null;
  creatorVerified: boolean;
  creatorTagline: string;
  khinkaliPrice: number;
}

function runQuery<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: unknown[],
  db?: DbClient
) {
  return db ? db.query<T>(sql, params) : query<T>(sql, params);
}

function normalizeTheme(theme: string | undefined): GoalTheme {
  if (theme === 'dark' || theme === 'gold' || theme === 'minimal') return theme;
  return 'classic';
}

function serializeWithCurrent(row: GoalRow, rawCurrent: number): SerializedGoal {
  const target = Math.max(1, Number(row.target_amount) || 1);
  const starting = Math.max(0, Number(row.starting_amount) || 0);
  const current = Math.max(0, starting + Math.max(0, rawCurrent));
  const pct =
    current > 0 ? Math.min(100, Math.max(4, Math.round((current / target) * 100))) : 0;

  return {
    id: row.id,
    creatorId: row.creator_id,
    title: row.title || 'ამ კვირის მიზანი',
    description: (row.description || '').trim(),
    targetAmount: target,
    currentAmount: current,
    unit: row.unit?.trim() || 'ხინკალი',
    theme: normalizeTheme(row.theme),
    startingAmount: starting,
    isPrimary: Boolean(row.is_primary),
    isActive: Boolean(row.is_active),
    progressPct: pct,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

export async function listCreatorGoals(
  creatorId: string,
  options?: { includeInactive?: boolean; db?: DbClient }
): Promise<SerializedGoal[]> {
  const db = options?.db;
  const whereActive = options?.includeInactive ? '' : 'AND is_active = TRUE';
  const goalsRes = await runQuery<GoalRow>(
    `SELECT * FROM goals
     WHERE creator_id = $1 ${whereActive}
     ORDER BY is_active DESC, is_primary DESC, created_at DESC`,
    [creatorId],
    db
  );

  if (goalsRes.rows.length === 0) return [];

  const minStarted = goalsRes.rows.reduce((earliest, g) => {
    const t = new Date(g.started_at).getTime();
    return Number.isFinite(t) && t < earliest ? t : earliest;
  }, Date.now());

  const supportsRes = await runQuery<{
    khinkali_count: number;
    amount_gel: number;
    paid_ts: string;
  }>(
    `SELECT khinkali_count, amount_gel, COALESCE(paid_at, created_at) AS paid_ts
     FROM supports
     WHERE creator_id = $1
       AND payment_status = 'paid'
       AND COALESCE(paid_at, created_at) >= $2`,
    [creatorId, new Date(minStarted).toISOString()],
    db
  );

  return goalsRes.rows.map((row) => {
    const startMs = new Date(row.started_at).getTime();
    const isGel = row.unit?.trim() === '₾';
    let sum = 0;
    for (const s of supportsRes.rows) {
      const paidMs = new Date(s.paid_ts).getTime();
      if (paidMs >= startMs) {
        sum += isGel ? Number(s.amount_gel) || 0 : Number(s.khinkali_count) || 0;
      }
    }
    return serializeWithCurrent(row, sum);
  });
}

export async function getGoalByIdForCreator(
  creatorId: string,
  goalId: string,
  db?: DbClient
): Promise<SerializedGoal | null> {
  const goals = await listCreatorGoals(creatorId, { includeInactive: true, db });
  return goals.find((g) => g.id === goalId) ?? null;
}

export async function listPublicGoalWall(limit = 60): Promise<GoalWallItem[]> {
  const res = await query<
    GoalRow & {
      creator_slug: string;
      creator_name: string;
      creator_avatar_url: string | null;
      creator_verified: boolean;
      creator_tagline: string;
      creator_khinkali_price: number;
    }
  >(
    `SELECT g.*,
            c.slug AS creator_slug,
            c.name AS creator_name,
            c.avatar_url AS creator_avatar_url,
            c.verified AS creator_verified,
            c.short_tagline AS creator_tagline,
            c.khinkali_price AS creator_khinkali_price
     FROM goals g
     JOIN creators c ON c.id = g.creator_id
     WHERE g.is_active = TRUE AND c.suspended = FALSE
     ORDER BY g.is_primary DESC, g.created_at DESC
     LIMIT $1`,
    [limit]
  );

  if (res.rows.length === 0) return [];

  const creatorIds = Array.from(new Set(res.rows.map((r) => r.creator_id)));
  const minStarted = res.rows.reduce((earliest, g) => {
    const t = new Date(g.started_at).getTime();
    return Number.isFinite(t) && t < earliest ? t : earliest;
  }, Date.now());

  const supportsRes = await query<{
    creator_id: string;
    khinkali_count: number;
    amount_gel: number;
    paid_ts: string;
  }>(
    `SELECT creator_id, khinkali_count, amount_gel, COALESCE(paid_at, created_at) AS paid_ts
     FROM supports
     WHERE creator_id = ANY($1::uuid[])
       AND payment_status = 'paid'
       AND COALESCE(paid_at, created_at) >= $2`,
    [creatorIds, new Date(minStarted).toISOString()]
  );

  const supportsByCreator = new Map<string, typeof supportsRes.rows>();
  for (const s of supportsRes.rows) {
    const list = supportsByCreator.get(s.creator_id) ?? [];
    list.push(s);
    supportsByCreator.set(s.creator_id, list);
  }

  return res.rows.map((row) => {
    const startMs = new Date(row.started_at).getTime();
    const isGel = row.unit?.trim() === '₾';
    const supports = supportsByCreator.get(row.creator_id) ?? [];
    let sum = 0;
    for (const s of supports) {
      if (new Date(s.paid_ts).getTime() >= startMs) {
        sum += isGel ? Number(s.amount_gel) || 0 : Number(s.khinkali_count) || 0;
      }
    }
    const base = serializeWithCurrent(row, sum);
    const trimmedName = (row.creator_name || '').trim();
    return {
      ...base,
      creatorSlug: row.creator_slug,
      creatorName: row.creator_name,
      creatorInitial: trimmedName[0] || 'ნ',
      creatorAvatarUrl: row.creator_avatar_url,
      creatorVerified: Boolean(row.creator_verified),
      creatorTagline: row.creator_tagline || '',
      khinkaliPrice: row.creator_khinkali_price,
    };
  });
}

export async function syncLegacyGoalFields(
  creatorId: string,
  db?: DbClient
): Promise<SerializedGoal | null> {
  const activeGoals = await listCreatorGoals(creatorId, { includeInactive: false, db });
  const primary = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;

  if (primary) {
    if (!primary.isPrimary) {
      await runQuery('UPDATE goals SET is_primary = (id = $2) WHERE creator_id = $1', [creatorId, primary.id], db);
      primary.isPrimary = true;
    }
    await runQuery(
      `UPDATE creators
       SET weekly_goal = $1,
           goal_title = $2,
           goal_unit = $3,
           updated_at = NOW()
       WHERE id = $4`,
      [primary.targetAmount, primary.title, primary.unit, creatorId],
      db
    );
  } else {
    await runQuery(
      `UPDATE creators
       SET weekly_goal = 0,
           updated_at = NOW()
       WHERE id = $1`,
      [creatorId],
      db
    );
  }

  return primary;
}

export async function emitGoalsUpdated(creator: Pick<CreatorRow, 'id' | 'slug'>): Promise<void> {
  const goals = await listCreatorGoals(creator.id, { includeInactive: false });
  emitCreatorEvent(creator.slug, {
    type: 'goals_updated',
    goals: goals.map((g) => ({
      id: g.id,
      title: g.title,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      unit: g.unit,
      theme: g.theme,
      isPrimary: g.isPrimary,
      isActive: g.isActive,
      progressPct: g.progressPct,
    })),
    timestamp: new Date().toISOString(),
  });
}

export async function backfillLegacyGoalsIfMissing(): Promise<void> {
  const res = await query<CreatorRow>(
    `SELECT c.*
     FROM creators c
     WHERE c.weekly_goal > 0
       AND NOT EXISTS (SELECT 1 FROM goals g WHERE g.creator_id = c.id)`
  );

  for (const c of res.rows) {
    const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    await query(
      `INSERT INTO goals (
         id, creator_id, title, target_amount, unit, theme, starting_amount, is_primary, is_active, started_at
       ) VALUES ($1, $2, $3, $4, $5, 'classic', $6, TRUE, TRUE, $7)`,
      [
        crypto.randomUUID(),
        c.id,
        c.goal_title || 'ამ კვირის მიზანი',
        c.weekly_goal,
        c.goal_unit?.trim() || 'ხინკალი',
        Math.max(0, Number(c.opening_weekly_khinkali) || 0),
        startDate,
      ]
    );
  }
}
