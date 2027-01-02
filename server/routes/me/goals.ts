import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query, withTransaction } from '../../db';
import { goalCreateSchema, goalUpdateSchema } from '../../validation';
import {
  emitGoalsUpdated,
  listCreatorGoals,
  syncLegacyGoalFields,
  type GoalRow,
} from '../../goals';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const goalsRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Multi-Goal Management (Kisa.ge style)
// ---------------------------------------------------------------------------

goalsRoutes.get('/goals', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});

goalsRoutes.post('/goals', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = goalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const existing = await listCreatorGoals(creator.id, { includeInactive: true });
  if (existing.length >= 20) {
    return c.json({ error: 'მაქსიმუმ 20 მიზნის შენახვა შეიძლება' }, 400);
  }
  const hasActivePrimary = existing.some((g) => g.isActive && g.isPrimary);
  const isPrimary = parsed.data.isPrimary === true || !hasActivePrimary;
  const id = crypto.randomUUID();

  await withTransaction(async (tx) => {
    if (isPrimary) {
      await tx.query('UPDATE goals SET is_primary = FALSE WHERE creator_id = $1', [creator.id]);
    }
    await tx.query(
      `INSERT INTO goals (
         id, creator_id, title, description, target_amount, unit, theme, starting_amount, is_primary, is_active, started_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, NOW())`,
      [
        id,
        creator.id,
        parsed.data.title,
        parsed.data.description || '',
        parsed.data.targetAmount,
        parsed.data.unit,
        parsed.data.theme,
        0,
        isPrimary,
      ]
    );
    await syncLegacyGoalFields(creator.id, tx);
    await tx.query('UPDATE creators SET goals_enabled = TRUE, updated_at = NOW() WHERE id = $1', [
      creator.id,
    ]);
  });

  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  const goal = goals.find((g) => g.id === id) ?? null;
  return c.json({ goal, goals }, 201);
});

goalsRoutes.patch('/goals/:id', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = goalUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const check = await query<GoalRow>('SELECT * FROM goals WHERE id = $1 AND creator_id = $2', [
    id,
    creator.id,
  ]);
  const existing = check.rows[0];
  if (!existing) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }

  const nextActive = parsed.data.isActive ?? existing.is_active;
  const nextPrimary =
    nextActive === false ? false : (parsed.data.isPrimary ?? existing.is_primary);
  const nextCompletedAt =
    nextActive === false
      ? existing.completed_at || new Date().toISOString()
      : null;

  await withTransaction(async (tx) => {
    if (nextPrimary) {
      await tx.query('UPDATE goals SET is_primary = FALSE WHERE creator_id = $1', [creator.id]);
    }
    await tx.query(
      `UPDATE goals
       SET title = $1,
           description = $2,
           target_amount = $3,
           unit = $4,
           theme = $5,
           starting_amount = $6,
           is_primary = $7,
           is_active = $8,
           completed_at = $9,
           updated_at = NOW()
       WHERE id = $10 AND creator_id = $11`,
      [
        parsed.data.title ?? existing.title,
        parsed.data.description ?? existing.description ?? '',
        parsed.data.targetAmount ?? existing.target_amount,
        parsed.data.unit ?? existing.unit,
        parsed.data.theme ?? existing.theme,
        0,
        nextPrimary,
        nextActive,
        nextCompletedAt,
        id,
        creator.id,
      ]
    );
    await syncLegacyGoalFields(creator.id, tx);
  });

  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  const goal = goals.find((g) => g.id === id) ?? null;
  return c.json({ goal, goals });
});

goalsRoutes.post('/goals/:id/reset', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  const res = await query(
    `UPDATE goals
     SET starting_amount = 0,
         started_at = NOW(),
         is_active = TRUE,
         completed_at = NULL,
         updated_at = NOW()
     WHERE id = $1 AND creator_id = $2
     RETURNING id`,
    [id, creator.id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }
  await syncLegacyGoalFields(creator.id);
  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});

goalsRoutes.delete('/goals/:id', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }
  const id = c.req.param('id');
  let deleted = false;
  await withTransaction(async (tx) => {
    const res = await tx.query('DELETE FROM goals WHERE id = $1 AND creator_id = $2 RETURNING id', [
      id,
      creator.id,
    ]);
    deleted = res.rows.length > 0;
    if (deleted) {
      await syncLegacyGoalFields(creator.id, tx);
    }
  });
  if (!deleted) {
    return c.json({ error: 'მიზანი ვერ მოიძებნა' }, 404);
  }
  await emitGoalsUpdated(creator);
  const goals = await listCreatorGoals(creator.id, { includeInactive: true });
  return c.json({ goals });
});
