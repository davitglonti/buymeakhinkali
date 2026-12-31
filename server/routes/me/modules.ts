import { Hono } from 'hono';
import { query } from '../../db';
import { computeCreatorStats, serializeCreator, type CreatorRow } from '../../ledger';
import { modulesUpdateSchema, onboardingSchema } from '../../validation';
import { resolveModulesFromPresets } from '../../../src/utils/creatorModules';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const moduleRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Modular Creator OS: Onboarding Presets & Module Toggles
// ---------------------------------------------------------------------------

moduleRoutes.post('/onboarding', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const modules = resolveModulesFromPresets(parsed.data.presets);
  const greetingPrice =
    parsed.data.greetingPriceGel ?? creator.greeting_price_gel ?? 50;

  const updatedRes = await query<CreatorRow>(
    `UPDATE creators
     SET goals_enabled = $1,
         obs_enabled = $2,
         media_share_enabled = $3,
         greeting_enabled = $4,
         membership_enabled = $5,
         greeting_price_gel = $6,
         onboarding_completed = TRUE,
         updated_at = NOW()
     WHERE id = $7
     RETURNING *`,
    [
      modules.goalsEnabled,
      modules.obsEnabled,
      modules.mediaShareEnabled,
      modules.greetingEnabled,
      modules.membershipEnabled,
      greetingPrice,
      creator.id,
    ]
  );

  const updated = updatedRes.rows[0];
  const stats = await computeCreatorStats(updated);
  return c.json({
    ok: true,
    creator: serializeCreator(updated, stats, { includePrivate: true }),
    modules,
  });
});

moduleRoutes.patch('/modules', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = modulesUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const next = {
    goalsEnabled: parsed.data.goalsEnabled ?? creator.goals_enabled !== false,
    obsEnabled: parsed.data.obsEnabled ?? creator.obs_enabled !== false,
    mediaShareEnabled: parsed.data.mediaShareEnabled ?? Boolean(creator.media_share_enabled),
    greetingEnabled: parsed.data.greetingEnabled ?? Boolean(creator.greeting_enabled),
    membershipEnabled: parsed.data.membershipEnabled ?? Boolean(creator.membership_enabled),
  };

  const updatedRes = await query<CreatorRow>(
    `UPDATE creators
     SET goals_enabled = $1,
         obs_enabled = $2,
         media_share_enabled = $3,
         greeting_enabled = $4,
         membership_enabled = $5,
         updated_at = NOW()
     WHERE id = $6
     RETURNING *`,
    [
      next.goalsEnabled,
      next.obsEnabled,
      next.mediaShareEnabled,
      next.greetingEnabled,
      next.membershipEnabled,
      creator.id,
    ]
  );

  const updated = updatedRes.rows[0];
  const stats = await computeCreatorStats(updated);
  return c.json({
    ok: true,
    creator: serializeCreator(updated, stats, { includePrivate: true }),
    modules: next,
  });
});
