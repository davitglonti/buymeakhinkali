import { Hono } from 'hono';
import { query } from '../../db';
import { getPlatformSettings } from '../../ledger';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const analyticsRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Individual Creator Analytics (Day / Week / Month)
// ---------------------------------------------------------------------------

analyticsRoutes.get('/analytics', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  if (!creator) {
    return c.json({ error: 'პროფილი ვერ მოიძებნა' }, 404);
  }

  const rawPeriod = (c.req.query('period') || 'week').toLowerCase();
  const period: 'day' | 'week' | 'month' =
    rawPeriod === 'day' || rawPeriod === 'month' ? rawPeriod : 'week';

  const now = new Date();
  let startMs: number;
  if (period === 'day') {
    startMs = now.getTime() - 24 * 60 * 60 * 1000;
  } else if (period === 'week') {
    startMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else {
    startMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }

  const [settings, supportsRes] = await Promise.all([
    getPlatformSettings(),
    query<{
      supporter_name: string;
      khinkali_count: number;
      amount_gel: number;
      tier_label: string;
      paid_ts: string;
    }>(
      `SELECT supporter_name, khinkali_count, amount_gel, tier_label,
              COALESCE(paid_at, created_at) AS paid_ts
       FROM supports
       WHERE creator_id = $1
         AND payment_status = 'paid'
         AND COALESCE(paid_at, created_at) >= $2
       ORDER BY COALESCE(paid_at, created_at) ASC`,
      [creator.id, new Date(startMs).toISOString()]
    ),
  ]);

  const rows = supportsRes.rows;
  const netFactor = 1 - settings.commissionPercent / 100;

  let grossGel = 0;
  let khinkaliCount = 0;
  const uniqueNames = new Set<string>();
  const dishMap = new Map<string, { label: string; count: number; totalGel: number }>();
  const donorMap = new Map<string, { name: string; totalGel: number; donations: number }>();

  const buckets: { key: string; label: string; amountGel: number; count: number }[] = [];
  const bucketIndex = new Map<string, number>();

  if (period === 'day') {
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 60 * 60 * 1000);
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}-${d.getUTCHours()}`;
      const localHour = (d.getUTCHours() + 4) % 24;
      bucketIndex.set(key, buckets.length);
      buckets.push({
        key,
        label: `${String(localHour).padStart(2, '0')}:00`,
        amountGel: 0,
        count: 0,
      });
    }
  } else {
    const days = period === 'week' ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
      const label = `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      bucketIndex.set(key, buckets.length);
      buckets.push({ key, label, amountGel: 0, count: 0 });
    }
  }

  for (const r of rows) {
    const amt = Number(r.amount_gel) || 0;
    const cnt = Number(r.khinkali_count) || 0;
    grossGel += amt;
    khinkaliCount += cnt;

    const cleanName = (r.supporter_name || 'ანონიმური').trim();
    uniqueNames.add(cleanName.toLowerCase());

    const rawLabel = (r.tier_label || '')
      .trim()
      .replace(/^\d+\s*[×x]\s*/i, '')
      .trim();
    const dishLabel = rawLabel || 'ხინკალი';
    const dishEntry = dishMap.get(dishLabel) ?? { label: dishLabel, count: 0, totalGel: 0 };
    dishEntry.count += 1;
    dishEntry.totalGel += amt;
    dishMap.set(dishLabel, dishEntry);

    const donorKey = cleanName.toLowerCase();
    const donorEntry = donorMap.get(donorKey) ?? { name: cleanName, totalGel: 0, donations: 0 };
    donorEntry.totalGel += amt;
    donorEntry.donations += 1;
    donorMap.set(donorKey, donorEntry);

    const ts = new Date(r.paid_ts);
    const key =
      period === 'day'
        ? `${ts.getUTCFullYear()}-${ts.getUTCMonth()}-${ts.getUTCDate()}-${ts.getUTCHours()}`
        : `${ts.getUTCFullYear()}-${ts.getUTCMonth()}-${ts.getUTCDate()}`;
    const idx = bucketIndex.get(key);
    if (idx !== undefined) {
      buckets[idx].amountGel += amt;
      buckets[idx].count += 1;
    }
  }

  const dishes = Array.from(dishMap.values())
    .sort((a, b) => b.totalGel - a.totalGel)
    .slice(0, 8)
    .map((d) => ({
      ...d,
      pct: grossGel > 0 ? Math.round((d.totalGel / grossGel) * 100) : 0,
    }));

  const topDonors = Array.from(donorMap.values())
    .sort((a, b) => b.totalGel - a.totalGel)
    .slice(0, 8);

  return c.json({
    period,
    creatorName: creator.name,
    commissionPercent: settings.commissionPercent,
    totals: {
      grossGel,
      netGel: Math.floor(grossGel * netFactor),
      donationsCount: rows.length,
      khinkaliCount,
      uniqueDonors: uniqueNames.size,
      avgGel: rows.length > 0 ? Math.round((grossGel / rows.length) * 10) / 10 : 0,
      topDish: dishes[0]?.label || null,
    },
    series: buckets,
    dishes,
    topDonors,
  });
});
