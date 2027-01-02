import { Hono } from 'hono';
import { query, withTransaction } from '../db';
import { createSession, hashPassword, requireAdmin, verifyPassword } from '../auth';
import {
  autoConfirmExpiredGreetings,
  computeCreatorStats,
  formatGeorgianDate,
  getPlatformSettings,
  type CreatorRow,
} from '../ledger';
import { rateLimit } from '../rateLimit';
import { passwordChangeSchema, platformSettingsSchema } from '../validation';
import type { AppEnv } from '../types';

export const adminRoutes = new Hono<AppEnv>();
const adminPasswordLimiter = rateLimit({ key: 'admin-password', max: 8, windowMs: 15 * 60 * 1000 });

adminRoutes.use('*', requireAdmin);

adminRoutes.get('/overview', async (c) => {
  await autoConfirmExpiredGreetings();
  const creatorsRes = await query<CreatorRow & { email: string; created_at: string }>(
    `SELECT cr.*, u.email
     FROM creators cr
     JOIN users u ON u.id = cr.user_id
     ORDER BY cr.created_at DESC`
  );

  const turnoverRes = await query<{ total: string; paid_count: string }>(
    `SELECT
       COALESCE(SUM(CASE WHEN paid_at >= date_trunc('month', NOW()) THEN amount_gel ELSE 0 END), 0)::text AS total,
       COUNT(*)::text AS paid_count
     FROM supports
     WHERE payment_status = 'paid'`
  );

  const greetingTurnoverRes = await query<{ total: string }>(
    `SELECT
       COALESCE(SUM(CASE WHEN confirmed_at >= date_trunc('month', NOW()) THEN amount_gel ELSE 0 END), 0)::text AS total
     FROM greetings
     WHERE status = 'confirmed'`
  );

  const disputedGreetingsRes = await query<{
    id: string;
    code: string;
    creator_name: string;
    creator_slug: string;
    recipient_name: string;
    buyer_name: string;
    occasion: string;
    amount_gel: number;
    dispute_reason: string;
    created_at: string;
  }>(
    `SELECT g.id, g.code, cr.name AS creator_name, cr.slug AS creator_slug,
            g.recipient_name, g.buyer_name, g.occasion, g.amount_gel,
            g.dispute_reason, g.created_at
     FROM greetings g
     JOIN creators cr ON cr.id = g.creator_id
     WHERE g.status = 'disputed'
     ORDER BY g.created_at DESC
     LIMIT 30`
  );

  const pendingRes = await query<{ count: string; sum_gel: string }>(
    `SELECT COUNT(*)::text AS count, COALESCE(SUM(amount_gel), 0)::text AS sum_gel
     FROM payouts
     WHERE status = 'pending'`
  );

  const requestsRes = await query<{
    id: string;
    author_name: string;
    amount_gel: number;
    account_label: string;
    iban_snapshot: string;
    status: 'pending' | 'approved' | 'paid' | 'rejected';
    created_at: string;
  }>(
    `SELECT id, author_name, amount_gel, account_label, iban_snapshot, status, created_at
     FROM payouts
     ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
     LIMIT 50`
  );

  const supportsRes = await query<{
    id: string;
    creator_name: string;
    creator_slug: string;
    supporter_name: string;
    khinkali_count: number;
    amount_gel: number;
    message: string;
    payment_status: 'pending' | 'paid' | 'failed';
    hidden: boolean;
    created_at: string;
  }>(
    `SELECT s.id, cr.name AS creator_name, cr.slug AS creator_slug, s.supporter_name,
            s.khinkali_count, s.amount_gel, s.message, s.payment_status, s.hidden, s.created_at
     FROM supports s
     JOIN creators cr ON cr.id = s.creator_id
     ORDER BY s.created_at DESC
     LIMIT 60`
  );

  const authors = await Promise.all(
    creatorsRes.rows.map(async (row) => {
      const stats = await computeCreatorStats(row, undefined, { skipAutoConfirm: true });
      return {
        id: row.id,
        userId: row.user_id,
        email: row.email,
        slug: row.slug,
        name: row.name,
        tagline: row.tagline,
        khinkaliPrice: row.khinkali_price,
        verified: Boolean(row.verified),
        suspended: Boolean(row.suspended),
        iban: row.iban || '',
        monthlyKhinkali: stats.monthlyKhinkali,
        availableBalanceGel: stats.availableBalanceGel,
        totalReceivedGel: stats.totalReceivedGel,
        createdAt: formatGeorgianDate(row.created_at, true),
      };
    })
  );

  const settings = await getPlatformSettings();
  const dbCreators = creatorsRes.rows.length;
  const dbMonthTurnover =
    Number(turnoverRes.rows[0]?.total ?? 0) + Number(greetingTurnoverRes.rows[0]?.total ?? 0);
  const dbPaidCount = Number(turnoverRes.rows[0]?.paid_count ?? 0);
  const dbPending = Number(pendingRes.rows[0]?.count ?? 0);
  const dbPendingGel = Number(pendingRes.rows[0]?.sum_gel ?? 0);

  return c.json({
    settings,
    stats: {
      authorsCount: dbCreators,
      monthlyTurnoverGel: dbMonthTurnover,
      platformFeeGel: Math.round(dbMonthTurnover * (settings.commissionPercent / 100) * 100) / 100,
      paidSupportsCount: dbPaidCount,
      pendingCount: dbPending,
      pendingGel: dbPendingGel,
    },
    disputedGreetings: disputedGreetingsRes.rows.map((g) => ({
      id: g.id,
      code: g.code,
      creatorName: g.creator_name,
      creatorSlug: g.creator_slug,
      recipientName: g.recipient_name,
      buyerName: g.buyer_name,
      occasion: g.occasion,
      amountGel: g.amount_gel,
      disputeReason: g.dispute_reason,
      date: formatGeorgianDate(g.created_at, false),
    })),
    requests: requestsRes.rows.map((r) => ({
      id: r.id,
      author: r.author_name,
      amount: r.amount_gel,
      account: r.account_label,
      iban: r.iban_snapshot || '',
      date: formatGeorgianDate(r.created_at, false),
      status: r.status,
      approved: r.status === 'paid' || r.status === 'approved',
    })),
    authors,
    supports: supportsRes.rows.map((s) => ({
      id: s.id,
      creatorName: s.creator_name,
      creatorSlug: s.creator_slug,
      supporterName: s.supporter_name,
      count: s.khinkali_count,
      amountGel: s.amount_gel,
      message: s.message,
      paymentStatus: s.payment_status,
      hidden: s.hidden,
      date: formatGeorgianDate(s.created_at, false),
    })),
  });
});

adminRoutes.post('/payouts/:id/approve', async (c) => {
  const id = c.req.param('id');
  const res = await query<{ id: string; status: string }>(
    `UPDATE payouts
     SET status = 'paid', processed_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING id, status`,
    [id]
  );

  if (res.rows.length === 0) {
    return c.json({ error: 'მოთხოვნა ვერ მოიძებნა ან უკვე დამუშავებულია' }, 404);
  }

  return c.json({ ok: true, id: res.rows[0].id, status: 'paid' });
});

adminRoutes.post('/payouts/:id/reject', async (c) => {
  const id = c.req.param('id');
  const res = await query<{ id: string; status: string }>(
    `UPDATE payouts
     SET status = 'rejected', processed_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING id, status`,
    [id]
  );

  if (res.rows.length === 0) {
    return c.json({ error: 'მოთხოვნა ვერ მოიძებნა ან უკვე დამუშავებულია' }, 404);
  }

  return c.json({ ok: true, id: res.rows[0].id, status: 'rejected' });
});

adminRoutes.delete('/supports/:id', async (c) => {
  const id = c.req.param('id');
  const res = await query('UPDATE supports SET hidden = TRUE WHERE id = $1 RETURNING id', [id]);
  if (res.rows.length === 0) {
    return c.json({ error: 'მხარდაჭერა ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true });
});

adminRoutes.post('/supports/:id/restore', async (c) => {
  const id = c.req.param('id');
  const res = await query('UPDATE supports SET hidden = FALSE WHERE id = $1 RETURNING id', [id]);
  if (res.rows.length === 0) {
    return c.json({ error: 'მხარდაჭერა ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true });
});

adminRoutes.post('/creators/:id/verify', async (c) => {
  const id = c.req.param('id');
  const res = await query<{ id: string; verified: boolean }>(
    `UPDATE creators
     SET verified = NOT verified, updated_at = NOW()
     WHERE id = $1
     RETURNING id, verified`,
    [id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true, id: res.rows[0].id, verified: res.rows[0].verified });
});

adminRoutes.post('/creators/:id/suspend', async (c) => {
  const id = c.req.param('id');
  const res = await query<{ id: string; suspended: boolean }>(
    `UPDATE creators
     SET suspended = NOT suspended, updated_at = NOW()
     WHERE id = $1
     RETURNING id, suspended`,
    [id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true, id: res.rows[0].id, suspended: res.rows[0].suspended });
});

adminRoutes.delete('/creators/:id', async (c) => {
  const id = c.req.param('id');
  const creatorRes = await query<{ user_id: string }>('SELECT user_id FROM creators WHERE id = $1', [
    id,
  ]);
  const row = creatorRes.rows[0];
  if (!row) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  await query('DELETE FROM users WHERE id = $1', [row.user_id]);
  return c.json({ ok: true });
});

adminRoutes.post('/password', adminPasswordLimiter, async (c) => {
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

adminRoutes.patch('/settings', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = platformSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  await query(
    `UPDATE platform_settings
     SET commission_percent = $1,
         min_payout_gel = $2,
         default_khinkali_price = $3,
         support_email = $4,
         updated_at = NOW()
     WHERE id = 1`,
    [
      parsed.data.commissionPercent,
      parsed.data.minPayoutGel,
      parsed.data.defaultKhinkaliPrice,
      parsed.data.supportEmail,
    ]
  );

  const settings = await getPlatformSettings();
  return c.json({ ok: true, settings });
});

// Resolve a disputed personalized video greeting (confirm -> release Escrow to creator, refund -> reject)
adminRoutes.post('/greetings/:id/resolve', async (c) => {
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => null)) as { action?: 'confirm' | 'refund' } | null;
  if (body?.action !== 'confirm' && body?.action !== 'refund') {
    return c.json({ error: 'მიუთითეთ action: confirm ან refund' }, 400);
  }

  if (body.action === 'confirm') {
    const res = await query(
      `UPDATE greetings
       SET status = 'confirmed', confirmed_at = NOW()
       WHERE id = $1 AND status = 'disputed'
       RETURNING id`,
      [id]
    );
    if (res.rows.length === 0) {
      return c.json({ error: 'გასაჩივრებული სადღეგრძელო ვერ მოიძებნა' }, 404);
    }
    return c.json({ ok: true, status: 'confirmed' });
  }

  const res = await query(
    `UPDATE greetings
     SET status = 'rejected',
         reject_reason = 'ადმინისტრატორის გადაწყვეტილებით თანხა დაუბრუნდა მყიდველს.'
     WHERE id = $1 AND status = 'disputed'
     RETURNING id`,
    [id]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'გასაჩივრებული სადღეგრძელო ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true, status: 'rejected' });
});

// One-click cleanup of seeded demo creators (nika/ana/luka/sopo) while preserving real accounts
adminRoutes.post('/cleanup-demo', async (c) => {
  const res = await query<{ id: string }>(
    `DELETE FROM users
     WHERE email IN ('nika@example.com', 'ana@example.com', 'luka@example.com', 'sopo@example.com')
     RETURNING id`
  );
  return c.json({ ok: true, deletedCount: res.rows.length });
});
