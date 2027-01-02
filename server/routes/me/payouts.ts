import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query, withTransaction } from '../../db';
import {
  computeCreatorStats,
  formatGeorgianDate,
  getPlatformSettings,
  type CreatorRow,
} from '../../ledger';
import { membershipSettingsSchema } from '../../validation';
import type { AppEnv } from '../../types';
import { getCreatorForUser } from './helpers';

export const payoutRoutes = new Hono<AppEnv>();

const BANK_NAMES: Record<string, string> = {
  BG: 'BOG',
  TB: 'TBC',
  LB: 'Liberty',
  CR: 'Credo',
  BB: 'Basisbank',
  PC: 'ProCredit',
  TR: 'Tera',
  CD: 'Cartu',
  IS: 'Isbank',
  HB: 'Halyk',
};

// Transactional atomic payout request — prevents double withdrawals
payoutRoutes.post('/payouts', async (c) => {
  const user = c.get('user');

  const result = await withTransaction(async (tx) => {
    const creatorRes = await tx.query<CreatorRow>(
      'SELECT * FROM creators WHERE user_id = $1 FOR UPDATE',
      [user.id]
    );
    const creator = creatorRes.rows[0];
    if (!creator) {
      return { error: 'პროფილი ვერ მოიძებნა', status: 404 as const };
    }
    if (creator.suspended) {
      return {
        error: 'თქვენი გვერდი შეჩერებულია — თანხის გატანა დროებით დაბლოკილია',
        status: 403 as const,
      };
    }

    if (!creator.iban || creator.iban.trim().length < 10) {
      return { error: 'ჯერ მიუთითეთ საბანკო IBAN რეკვიზიტებში', status: 400 as const };
    }

    const stats = await computeCreatorStats(creator, tx);
    const settings = await getPlatformSettings(tx);
    if (stats.availableBalanceGel < settings.minPayoutGel) {
      return {
        error: `მინიმალური გასატანი თანხაა ${settings.minPayoutGel} ₾ (ბალანსი: ${stats.availableBalanceGel} ₾)`,
        status: 400 as const,
      };
    }

    const compactIban = creator.iban.replace(/\s+/g, '');
    const bankCode = compactIban.slice(4, 6).toUpperCase();
    const bankName =
      BANK_NAMES[bankCode] || (bankCode && /^[A-Z]{2}$/.test(bankCode) ? bankCode : 'IBAN');
    const last4 = compactIban.slice(-4) || '1234';
    const accountLabel = `${bankName} ···· ${last4}`;

    const payoutId = crypto.randomUUID();
    const insertRes = await tx.query<{
      id: string;
      amount_gel: number;
      account_label: string;
      status: string;
      created_at: string;
    }>(
      `INSERT INTO payouts (id, creator_id, author_name, amount_gel, account_label, iban_snapshot, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING id, amount_gel, account_label, status, created_at`,
      [payoutId, creator.id, creator.name, stats.availableBalanceGel, accountLabel, creator.iban]
    );

    const row = insertRes.rows[0];
    return {
      payout: {
        id: row.id,
        date: formatGeorgianDate(row.created_at, true),
        amount: row.amount_gel,
        account: row.account_label,
        status: 'მოლოდინში' as const,
      },
      status: 201 as const,
    };
  });

  if ('error' in result) {
    return c.json({ error: result.error }, result.status);
  }

  return c.json({ payout: result.payout }, 201);
});

payoutRoutes.patch('/membership-settings', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = membershipSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი პარამეტრები' }, 400);
  }

  await query(
    `UPDATE creators
     SET membership_enabled = $1,
         membership_tiers = $2,
         updated_at = NOW()
     WHERE user_id = $3`,
    [parsed.data.membershipEnabled, JSON.stringify(parsed.data.membershipTiers), user.id]
  );

  return c.json({ ok: true });
});

payoutRoutes.post('/memberships/:id/cancel', async (c) => {
  const user = c.get('user');
  const creator = await getCreatorForUser(user.id);
  const id = c.req.param('id');
  const res = await query(
    `UPDATE memberships SET status = 'cancelled', cancelled_at = NOW()
     WHERE id = $1
       AND status = 'active'
       AND (
         ($2::uuid IS NOT NULL AND creator_id = $2::uuid)
         OR LOWER(member_email) = LOWER($3)
       )
     RETURNING id`,
    [id, creator?.id ?? null, user.email]
  );
  if (res.rows.length === 0) {
    return c.json({ error: 'აქტიური წევრობა ვერ მოიძებნა' }, 404);
  }
  return c.json({ ok: true });
});
