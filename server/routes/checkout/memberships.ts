import crypto from 'node:crypto';
import { Hono } from 'hono';
import { query } from '../../db';
import { getSessionUser } from '../../auth';
import { membershipSubscribeSchema } from '../../validation';
import { computeCreatorStats, parseMembershipTiers, type CreatorRow } from '../../ledger';
import { listCreatorGoals } from '../../goals';
import { getClubTierLevel } from '../../../src/utils/clubTier';
import { emitDonationAlert } from '../../events';
import { sendTelegramDonationNotice } from '../../telegram';
import type { AppEnv } from '../../types';
import { generateReceiptCode } from './receipts';

export const membershipCheckoutRoutes = new Hono<AppEnv>();

// Monthly "Khinkali Club" Membership Subscription
membershipCheckoutRoutes.post('/creators/:slug/memberships/subscribe', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  const body = await c.req.json().catch(() => null);
  const parsed = membershipSubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'არასწორი მონაცემები' }, 400);
  }

  const creatorRes = await query<CreatorRow>('SELECT * FROM creators WHERE slug = $1', [slug]);
  const creator = creatorRes.rows[0];
  if (!creator) {
    return c.json({ error: 'ავტორი ვერ მოიძებნა' }, 404);
  }
  if (creator.suspended) {
    return c.json({ error: 'ეს გვერდი დროებით შეჩერებულია' }, 403);
  }
  if (creator.membership_enabled === false) {
    return c.json({ error: 'ამ ავტორს ხინკლის კლუბი გამორთული აქვს' }, 400);
  }

  const tiers = parseMembershipTiers(creator.membership_tiers);
  const tier = tiers.find((t) => t.id === parsed.data.tierId);
  if (!tier) {
    return c.json({ error: 'არჩეული კლუბის პაკეტი ვერ მოიძებნა' }, 400);
  }

  const sessionUser = await getSessionUser(c);
  if (!sessionUser) {
    return c.json(
      { error: 'კლუბში გასაწევრიანებლად გთხოვთ გაიაროთ ავტორიზაცია' },
      401
    );
  }

  let memberName = parsed.data.memberName.trim();
  const memberEmail = sessionUser.email.toLowerCase();

  if (!memberName) {
    if (sessionUser.creatorId) {
      const ownCreator = await query<{ name: string }>(
        'SELECT name FROM creators WHERE id = $1',
        [sessionUser.creatorId]
      );
      memberName =
        ownCreator.rows[0]?.name?.trim() || sessionUser.slug || sessionUser.email.split('@')[0];
    } else {
      memberName = sessionUser.slug || sessionUser.email.split('@')[0];
    }
  }

  const existingMemRes = await query<{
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
    [creator.id, memberEmail]
  );
  const existingMem = existingMemRes.rows[0];
  let upgraded = false;
  let membershipId: string;

  if (existingMem) {
    if (tier.id === existingMem.tier_id || tier.monthlyGel <= existingMem.monthly_gel) {
      return c.json(
        {
          error: `უკვე ხარ „${existingMem.tier_title}“ დონის აქტიური წევრი. შეგიძლია მხოლოდ უფრო მაღალ დონეზე გადასვლა.`,
        },
        409
      );
    }
    membershipId = existingMem.id;
    upgraded = true;
    await query(
      `UPDATE memberships
       SET tier_id = $1,
           tier_title = $2,
           monthly_gel = $3,
           member_name = $4
       WHERE id = $5`,
      [tier.id, tier.title, tier.monthlyGel, memberName, existingMem.id]
    );
  } else {
    membershipId = crypto.randomUUID();
    await query(
      `INSERT INTO memberships (id, creator_id, member_name, member_email, tier_id, tier_title, monthly_gel, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')`,
      [
        membershipId,
        creator.id,
        memberName,
        memberEmail,
        tier.id,
        tier.title,
        tier.monthlyGel,
      ]
    );
  }

  const supportId = crypto.randomUUID();
  const receiptCode = generateReceiptCode();
  const providerTxId = `club_${crypto.randomBytes(8).toString('hex')}`;
  const khinkaliEquivalent = Math.max(1, Math.round(tier.monthlyGel / creator.khinkali_price));
  const tierLabel = upgraded
    ? `👑 ${tier.title} — Upgrade (${tier.monthlyGel} ₾/თვე)`
    : `👑 ${tier.title} (${tier.monthlyGel} ₾/თვე)`;
  const message =
    parsed.data.message ||
    (upgraded
      ? `გადავიდა უფრო მაღალ დონეზე — ${tier.title}!`
      : `შემოუერთდა ხინკლის კლუბს — ${tier.title}!`);

  await query(
    `INSERT INTO supports (
       id, creator_id, supporter_name, khinkali_count, unit_price_gel, amount_gel,
       message, tier_label, is_club_member, payment_status, provider_tx_id, supporter_user_id, receipt_code, paid_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, 'paid', $9, $10, $11, NOW())`,
    [
      supportId,
      creator.id,
      memberName,
      khinkaliEquivalent,
      creator.khinkali_price,
      tier.monthlyGel,
      message,
      tierLabel,
      providerTxId,
      sessionUser?.id ?? null,
      receiptCode,
    ]
  );

  const stats = await computeCreatorStats(creator);
  const activeGoals = await listCreatorGoals(creator.id, { includeInactive: false });
  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0] ?? null;
  const clubTierLevel = getClubTierLevel({
    tierId: tier.id,
    tierTitle: tier.title,
    monthlyGel: tier.monthlyGel,
    isClubMember: true,
  });
  emitDonationAlert(creator.slug, {
    type: 'donation',
    id: supportId,
    supporterName: memberName,
    khinkaliCount: khinkaliEquivalent,
    amountGel: tier.monthlyGel,
    message,
    tierLabel,
    clubTier: clubTierLevel,
    weeklyCurrent: primaryGoal ? primaryGoal.currentAmount : stats.weeklyCurrent,
    weeklyGoal: primaryGoal ? primaryGoal.targetAmount : creator.weekly_goal,
    khinkaliPrice: creator.khinkali_price,
    goalTitle: primaryGoal ? primaryGoal.title : creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: primaryGoal ? primaryGoal.unit : creator.goal_unit?.trim() || 'ხინკალი',
    goals: activeGoals,
    ttsEnabled: creator.tts_enabled !== false,
    timestamp: new Date().toISOString(),
  });

  if (creator.telegram_chat_id) {
    void sendTelegramDonationNotice({
      chatId: creator.telegram_chat_id,
      creatorName: creator.name,
      supporterName: parsed.data.memberName,
      khinkaliCount: khinkaliEquivalent,
      amountGel: tier.monthlyGel,
      message,
      tierLabel,
    });
  }

  let unlockedReward: { title: string; url: string } | null = null;
  if (creator.reward_title && creator.reward_url) {
    unlockedReward = { title: creator.reward_title, url: creator.reward_url };
  }

  return c.json(
    {
      ok: true,
      membershipId,
      receiptCode,
      tierTitle: tier.title,
      tierLabel,
      monthlyGel: tier.monthlyGel,
      khinkaliEquivalent,
      unlockedReward,
    },
    201
  );
});
