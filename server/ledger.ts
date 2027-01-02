import type { DbClient } from './db';
import { query } from './db';

export interface CustomTier {
  id: string;
  emoji: string;
  title: string;
  khinkaliCount: number;
}

export interface MembershipTier {
  id: string;
  title: string;
  monthlyGel: number;
  perk: string;
}

export const DEFAULT_MEMBERSHIP_TIERS: MembershipTier[] = [
  { id: 'club-5', title: 'მეგობარი', monthlyGel: 5, perk: '„კლუბის წევრის“ ბეჯი და მადლობა ყოველ თვე' },
  { id: 'club-15', title: 'ფანი', monthlyGel: 15, perk: 'კლუბის წევრის ბეჯი + ადრეული წვდომა სიახლეებზე' },
  { id: 'club-30', title: 'VIP სუფრის წევრი', monthlyGel: 30, perk: 'კლუბის წევრის ბეჯი + სახელი ტიტრებში და დახურული ბონუსები' },
];

export type AlertTierStyle = 'classic' | 'ember' | 'emerald' | 'purple' | 'dark' | 'gold';
export type AlertTierSound = 'soft' | 'chime' | 'fanfare' | 'epic';

export interface AlertTier {
  id: string;
  minGel: number;
  maxGel: number | null;
  label: string;
  style: AlertTierStyle;
  sound: AlertTierSound;
  durationSec: number;
}

export const DEFAULT_ALERT_TIERS: AlertTier[] = [
  { id: 'tier-1', minGel: 1, maxGel: 4, label: 'მცირე მხარდაჭერა', style: 'classic', sound: 'soft', durationSec: 5 },
  { id: 'tier-2', minGel: 5, maxGel: 19, label: 'კარგი გახარება', style: 'emerald', sound: 'chime', durationSec: 7 },
  { id: 'tier-3', minGel: 20, maxGel: 49, label: 'სუფრის ვარსკვლავი', style: 'purple', sound: 'fanfare', durationSec: 9 },
  { id: 'tier-4', minGel: 50, maxGel: null, label: 'დიდი ქეიფი', style: 'gold', sound: 'epic', durationSec: 12 },
];

export interface CreatorRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  tagline: string;
  short_tagline: string;
  about: string;
  avatar_url: string | null;
  khinkali_price: number;
  min_donation_gel?: number;
  weekly_goal: number;
  account_holder: string;
  iban: string;
  social_instagram?: string;
  social_youtube?: string;
  social_tiktok?: string;
  social_twitch?: string;
  youtube_channel_id?: string;
  is_live?: boolean;
  live_platform?: string;
  live_url?: string;
  live_title?: string;
  live_viewer_count?: number;
  live_started_at?: string | null;
  live_checked_at?: string | null;
  verified?: boolean;
  suspended?: boolean;
  goal_title?: string;
  goal_unit?: string;
  overlay_key?: string;
  tts_enabled?: boolean;
  custom_tiers?: string;
  reward_title?: string;
  reward_url?: string;
  reward_min_khinkali?: number;
  telegram_chat_id?: string;
  media_share_enabled?: boolean;
  media_min_gel?: number;
  media_max_seconds?: number;
  media_auto_approve?: boolean;
  membership_enabled?: boolean;
  membership_tiers?: string;
  greeting_enabled?: boolean;
  greeting_price_gel?: number;
  greeting_turnaround_days?: number;
  greeting_rush_enabled?: boolean;
  alert_tiers?: string;
  profanity_filter_enabled?: boolean;
  blocked_words?: string;
  alert_moderation_enabled?: boolean;
  allow_external_gifs?: boolean;
  block_links_in_messages?: boolean;
  onboarding_completed?: boolean;
  goals_enabled?: boolean;
  obs_enabled?: boolean;
  opening_khinkali_month: number;
  opening_income_month_gel: number;
  opening_balance_gel: number;
  opening_total_received_gel: number;
  opening_weekly_khinkali: number;
}

export interface CreatorStats {
  monthlyKhinkali: number;
  monthlyIncomeGel: number;
  availableBalanceGel: number;
  pendingPayoutGel: number;
  totalReceivedGel: number;
  weeklyCurrent: number;
}

export async function autoConfirmExpiredGreetings(db?: DbClient): Promise<void> {
  const run = db ? db.query.bind(db) : query;
  await run(
    `UPDATE greetings
     SET status = 'confirmed',
         confirmed_at = NOW()
     WHERE status = 'delivered'
       AND auto_confirm_at IS NOT NULL
       AND auto_confirm_at <= NOW()`
  );
}

export async function computeCreatorStats(
  creator: CreatorRow,
  db?: DbClient,
  options?: { skipAutoConfirm?: boolean }
): Promise<CreatorStats> {
  const run = db ? db.query.bind(db) : query;
  if (!options?.skipAutoConfirm) {
    await autoConfirmExpiredGreetings(db);
  }

  const supportAgg = await run<{
    total_gel: string;
    month_khinkali: string;
    month_gel: string;
    week_khinkali: string;
  }>(
    `SELECT
       COALESCE(SUM(amount_gel), 0)::text AS total_gel,
       COALESCE(SUM(CASE WHEN paid_at >= date_trunc('month', NOW()) THEN khinkali_count ELSE 0 END), 0)::text AS month_khinkali,
       COALESCE(SUM(CASE WHEN paid_at >= date_trunc('month', NOW()) THEN amount_gel ELSE 0 END), 0)::text AS month_gel,
       COALESCE(SUM(CASE WHEN paid_at >= NOW() - INTERVAL '7 days' THEN khinkali_count ELSE 0 END), 0)::text AS week_khinkali
     FROM supports
     WHERE creator_id = $1 AND payment_status = 'paid'`,
    [creator.id]
  );

  const payoutAgg = await run<{
    committed_gel: string;
    pending_gel: string;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN status IN ('pending', 'approved', 'paid') THEN amount_gel ELSE 0 END), 0)::text AS committed_gel,
       COALESCE(SUM(CASE WHEN status = 'pending' THEN amount_gel ELSE 0 END), 0)::text AS pending_gel
     FROM payouts
     WHERE creator_id = $1`,
    [creator.id]
  );

  const greetingAgg = await run<{
    total_gel: string;
    month_gel: string;
  }>(
    `SELECT
       COALESCE(SUM(amount_gel), 0)::text AS total_gel,
       COALESCE(SUM(CASE WHEN confirmed_at >= date_trunc('month', NOW()) THEN amount_gel ELSE 0 END), 0)::text AS month_gel
     FROM greetings
     WHERE creator_id = $1 AND status = 'confirmed'`,
    [creator.id]
  );

  const s = supportAgg.rows[0];
  const p = payoutAgg.rows[0];
  const g = greetingAgg.rows[0];
  const platformSettings = await getPlatformSettings(db);
  const netFactor = Math.max(0, 1 - platformSettings.commissionPercent / 100);

  const totalGrossGel = Number(s?.total_gel ?? 0) + Number(g?.total_gel ?? 0);
  const monthKhinkali = Number(s?.month_khinkali ?? 0);
  const monthGrossGel = Number(s?.month_gel ?? 0) + Number(g?.month_gel ?? 0);
  const weekKhinkali = Number(s?.week_khinkali ?? 0);
  const committedPayoutsGel = Number(p?.committed_gel ?? 0);
  const pendingPayoutGel = Number(p?.pending_gel ?? 0);

  const netTotalGel = Math.floor(totalGrossGel * netFactor);
  const netMonthGel = Math.floor(monthGrossGel * netFactor);

  return {
    monthlyKhinkali: monthKhinkali,
    monthlyIncomeGel: netMonthGel,
    availableBalanceGel: Math.max(0, netTotalGel - committedPayoutsGel),
    pendingPayoutGel,
    totalReceivedGel: totalGrossGel,
    weeklyCurrent: Math.min(creator.weekly_goal, weekKhinkali),
  };
}

export interface PlatformSettings {
  commissionPercent: number;
  minPayoutGel: number;
  defaultKhinkaliPrice: number;
  supportEmail: string;
}

export async function getPlatformSettings(db?: DbClient): Promise<PlatformSettings> {
  const run = db ? db.query.bind(db) : query;
  const res = await run<{
    commission_percent: string;
    min_payout_gel: number;
    default_khinkali_price: number;
    support_email: string;
  }>(
    'SELECT commission_percent::text, min_payout_gel, default_khinkali_price, support_email FROM platform_settings WHERE id = 1'
  );
  const row = res.rows[0];
  if (!row) {
    return {
      commissionPercent: 5,
      minPayoutGel: 20,
      defaultKhinkaliPrice: 1,
      supportEmail: 'datiglonti@gmail.com',
    };
  }
  return {
    commissionPercent: Number(row.commission_percent),
    minPayoutGel: row.min_payout_gel,
    defaultKhinkaliPrice: row.default_khinkali_price,
    supportEmail: row.support_email,
  };
}

export function formatGeorgianDate(iso: string | Date, includeYear = true): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const months = ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'];
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = months[d.getUTCMonth()] ?? 'დეკ';
  return includeYear ? `${day} ${month} ${d.getUTCFullYear()}` : `${day} ${month}`;
}

export function parseCustomTiers(raw?: string): CustomTier[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t): t is CustomTier =>
          t &&
          typeof t.id === 'string' &&
          typeof t.title === 'string' &&
          typeof t.khinkaliCount === 'number' &&
          t.khinkaliCount >= 1
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function parseMembershipTiers(raw?: string): MembershipTier[] {
  if (!raw) return DEFAULT_MEMBERSHIP_TIERS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MEMBERSHIP_TIERS;
    return parsed
      .filter(
        (t): t is MembershipTier =>
          t &&
          typeof t.id === 'string' &&
          typeof t.title === 'string' &&
          typeof t.monthlyGel === 'number' &&
          t.monthlyGel >= 1
      )
      .slice(0, 4);
  } catch {
    return DEFAULT_MEMBERSHIP_TIERS;
  }
}

const VALID_ALERT_STYLES = new Set<AlertTierStyle>([
  'classic',
  'ember',
  'emerald',
  'purple',
  'dark',
  'gold',
]);
const VALID_ALERT_SOUNDS = new Set<AlertTierSound>(['soft', 'chime', 'fanfare', 'epic']);

export function parseAlertTiers(raw?: string): AlertTier[] {
  if (!raw) return DEFAULT_ALERT_TIERS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ALERT_TIERS;
    const valid = parsed
      .filter(
        (t): t is AlertTier =>
          t &&
          typeof t.id === 'string' &&
          typeof t.label === 'string' &&
          typeof t.minGel === 'number' &&
          t.minGel >= 1
      )
      .map((t) => ({
        id: t.id,
        minGel: Math.max(1, Math.floor(t.minGel)),
        maxGel:
          t.maxGel === null || t.maxGel === undefined || t.maxGel === 0
            ? null
            : Math.max(Math.floor(t.minGel), Math.floor(Number(t.maxGel))),
        label: t.label.trim().slice(0, 40) || 'მხარდაჭერა',
        style: VALID_ALERT_STYLES.has(t.style) ? t.style : 'classic',
        sound: VALID_ALERT_SOUNDS.has(t.sound) ? t.sound : 'chime',
        durationSec: Math.max(3, Math.min(20, Math.floor(Number(t.durationSec) || 6))),
      }))
      .sort((a, b) => a.minGel - b.minGel)
      .slice(0, 8);
    return valid.length > 0 ? valid : DEFAULT_ALERT_TIERS;
  } catch {
    return DEFAULT_ALERT_TIERS;
  }
}

export function matchAlertTier(tiers: AlertTier[], amountGel: number): AlertTier | null {
  if (!tiers.length) return null;
  const sorted = [...tiers].sort((a, b) => b.minGel - a.minGel);
  for (const tier of sorted) {
    if (amountGel >= tier.minGel && (tier.maxGel === null || amountGel <= tier.maxGel)) {
      return tier;
    }
  }
  return null;
}

export function serializeCreator(
  creator: CreatorRow,
  stats?: CreatorStats,
  options?: { includePrivate?: boolean }
) {
  const trimmedName = creator.name.trim();
  const base = {
    id: creator.id,
    slug: creator.slug,
    name: creator.name,
    shortName: trimmedName.split(' ')[0] || trimmedName,
    initial: trimmedName[0] || 'ნ',
    tagline: creator.tagline,
    shortTagline: creator.short_tagline || creator.tagline,
    about: creator.about,
    avatarUrl: creator.avatar_url,
    khinkaliPrice: creator.khinkali_price,
    minDonationGel: Math.max(1, creator.min_donation_gel ?? 1),
    weeklyGoal: creator.weekly_goal,
    weeklyCurrent: stats?.weeklyCurrent ?? creator.opening_weekly_khinkali,
    goalTitle: creator.goal_title || 'ამ კვირის მიზანი',
    goalUnit: creator.goal_unit?.trim() || 'ხინკალი',
    verified: Boolean(creator.verified),
    customTiers: parseCustomTiers(creator.custom_tiers),
    alertTiers: parseAlertTiers(creator.alert_tiers),
    allowExternalGifs: creator.allow_external_gifs !== false,
    rewardTitle: creator.reward_title || '',
    rewardMinKhinkali: creator.reward_min_khinkali ?? 3,
    hasReward: Boolean(creator.reward_title && creator.reward_url),
    mediaShareEnabled: creator.media_share_enabled !== false,
    mediaMinGel: creator.media_min_gel ?? 5,
    mediaMaxSeconds: creator.media_max_seconds ?? 30,
    mediaAutoApprove: Boolean(creator.media_auto_approve),
    membershipEnabled: creator.membership_enabled !== false,
    membershipTiers: parseMembershipTiers(creator.membership_tiers),
    greetingEnabled: creator.greeting_enabled !== false,
    greetingPriceGel: creator.greeting_price_gel ?? 50,
    greetingTurnaroundDays: creator.greeting_turnaround_days ?? 3,
    greetingRushEnabled: creator.greeting_rush_enabled !== false,
    onboardingCompleted: creator.onboarding_completed !== false,
    goalsEnabled: creator.goals_enabled !== false,
    obsEnabled: creator.obs_enabled !== false,
    socialInstagram: creator.social_instagram || '',
    socialYoutube: creator.social_youtube || '',
    socialTiktok: creator.social_tiktok || '',
    socialTwitch: creator.social_twitch || '',
    isLive: Boolean(creator.is_live),
    livePlatform: creator.live_platform || '',
    liveUrl: creator.live_url || '',
    liveTitle: creator.live_title || '',
    liveViewerCount: Number(creator.live_viewer_count ?? 0),
    liveStartedAt: creator.live_started_at || null,
    accountHolder: options?.includePrivate ? creator.account_holder : '',
    iban: options?.includePrivate ? creator.iban : '',
  };

  if (options?.includePrivate) {
    return {
      ...base,
      overlayKey: creator.overlay_key || '',
      ttsEnabled: creator.tts_enabled !== false,
      rewardUrl: creator.reward_url || '',
      telegramChatId: creator.telegram_chat_id || '',
      profanityFilterEnabled: creator.profanity_filter_enabled !== false,
      blockedWords: creator.blocked_words || '',
      alertModerationEnabled: Boolean(creator.alert_moderation_enabled),
      blockLinksInMessages: creator.block_links_in_messages !== false,
    };
  }

  return base;
}

export interface TopDonorItem {
  label: string;
  count: number;
  isDish: boolean;
}

export interface TopDonorSummary {
  name: string;
  totalKhinkali: number;
  totalGel: number;
  donationsCount: number;
  isTamada: boolean;
  clubTier?: 'bronze' | 'silver' | 'gold' | null;
  items: TopDonorItem[];
}

export interface RawSupportForTopDonors {
  supporter_user_id?: string | null;
  supporter_name: string;
  khinkali_count: number;
  amount_gel: number;
  tier_label: string;
  created_at?: string;
}

export function isAnonymousSupporterName(name: string): boolean {
  const clean = (name || '').trim().toLowerCase();
  return !clean || clean === 'ანონიმური' || clean === 'anonymous';
}

export function aggregateTopDonors(
  rows: RawSupportForTopDonors[],
  options?: {
    limit?: number;
    clubTierByUserId?: Map<string, 'bronze' | 'silver' | 'gold'>;
    clubTierByNameLower?: Map<string, 'bronze' | 'silver' | 'gold'>;
    displayNameByUserId?: Map<string, string>;
  }
): TopDonorSummary[] {
  const limit = options?.limit ?? 5;
  const clubTierByUserId = options?.clubTierByUserId;
  const clubTierByNameLower = options?.clubTierByNameLower;
  const displayNameByUserId = options?.displayNameByUserId;

  const bySupporter = new Map<
    string,
    {
      userId: string | null;
      name: string;
      totalKhinkali: number;
      totalGel: number;
      donationsCount: number;
      isTamada: boolean;
      dishes: Map<string, number>;
      plainKhinkali: number;
    }
  >();

  for (const row of rows) {
    const rawName = (row.supporter_name || '').trim();
    if (isAnonymousSupporterName(rawName)) {
      // Anonymous gifts still count in creator stats/goals, but never merge into a fake leaderboard slot
      continue;
    }

    const userId = row.supporter_user_id || null;
    const key = userId ? `user:${userId}` : `name:${rawName.toLowerCase()}`;
    const preferredName = (userId && displayNameByUserId?.get(userId)) || rawName;

    let entry = bySupporter.get(key);
    if (!entry) {
      entry = {
        userId,
        name: preferredName,
        totalKhinkali: 0,
        totalGel: 0,
        donationsCount: 0,
        isTamada: false,
        dishes: new Map(),
        plainKhinkali: 0,
      };
      bySupporter.set(key, entry);
    }

    const amount = Number(row.amount_gel) || 0;
    entry.totalKhinkali += Number(row.khinkali_count) || 0;
    entry.totalGel += amount;
    entry.donationsCount += 1;

    const rawLabel = (row.tier_label || '').trim();
    const lowerRaw = rawLabel.toLowerCase();
    if (lowerRaw.includes('თამად') || lowerRaw.includes('tamada') || amount >= 250) {
      entry.isTamada = true;
    }

    const qtyMatch = rawLabel.match(/^(\d+)\s*[×x]\s*(.+)$/i);
    const parsedCount = qtyMatch ? Number(qtyMatch[1]) || 1 : 1;
    const label = qtyMatch ? qtyMatch[2].trim() : rawLabel;

    if (label && label !== 'ხინკალი') {
      entry.dishes.set(label, (entry.dishes.get(label) || 0) + parsedCount);
    } else {
      entry.plainKhinkali += Number(row.khinkali_count) || 0;
    }
  }

  return Array.from(bySupporter.values())
    .sort((a, b) => b.totalGel - a.totalGel || b.totalKhinkali - a.totalKhinkali)
    .slice(0, limit)
    .map((entry) => {
      const items: TopDonorItem[] = Array.from(entry.dishes.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => ({ label, count, isDish: true }));
      if (entry.plainKhinkali > 0) {
        items.push({ label: 'ხინკალი', count: entry.plainKhinkali, isDish: false });
      }
      const clubTier =
        (entry.userId ? clubTierByUserId?.get(entry.userId) : undefined) ||
        clubTierByNameLower?.get(entry.name.toLowerCase()) ||
        null;
      return {
        name: entry.name,
        totalKhinkali: entry.totalKhinkali,
        totalGel: entry.totalGel,
        donationsCount: entry.donationsCount,
        isTamada: entry.isTamada,
        clubTier,
        items,
      };
    });
}

function resolveClubLevel(tierId: string, tierTitle: string, monthlyGel: number): 'bronze' | 'silver' | 'gold' {
  const text = `${tierId || ''} ${tierTitle || ''}`.toLowerCase();
  if (monthlyGel >= 30 || text.includes('vip') || text.includes('თამად') || text.includes('ოქრო')) {
    return 'gold';
  }
  if (monthlyGel >= 15 || text.includes('ფან') || text.includes('ვერცხლ')) {
    return 'silver';
  }
  return 'bronze';
}

export function getTbilisiWeekStartIso(now: Date = new Date()): string {
  // Asia/Tbilisi is fixed UTC+4 (no DST). Compute Monday 00:00 Tbilisi time.
  const offsetMs = 4 * 60 * 60 * 1000;
  const localMs = now.getTime() + offsetMs;
  const local = new Date(localMs);
  const day = local.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? 6 : day - 1;
  local.setUTCDate(local.getUTCDate() - diffToMonday);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offsetMs).toISOString();
}

export async function computeTopDonors(
  creatorId: string,
  options?: { includeHidden?: boolean; limit?: number; sinceIso?: string }
): Promise<TopDonorSummary[]> {
  const includeHidden = Boolean(options?.includeHidden);
  const limit = options?.limit ?? 5;
  const sinceIso = options?.sinceIso?.trim() || null;

  const supportsParams: unknown[] = [creatorId];
  let sinceClause = '';
  if (sinceIso) {
    supportsParams.push(sinceIso);
    sinceClause = `AND COALESCE(paid_at, created_at) >= $${supportsParams.length}`;
  }

  const [res, memRes] = await Promise.all([
    query<RawSupportForTopDonors>(
      `SELECT supporter_user_id,
              supporter_name,
              khinkali_count,
              amount_gel,
              COALESCE(tier_label, '') AS tier_label,
              COALESCE(paid_at, created_at) AS created_at
       FROM supports
       WHERE creator_id = $1 AND payment_status = 'paid' ${includeHidden ? '' : 'AND hidden = FALSE'} ${sinceClause}
       ORDER BY COALESCE(paid_at, created_at) DESC`,
      supportsParams
    ),
    query<{
      user_id: string | null;
      member_name: string;
      tier_id: string;
      tier_title: string;
      monthly_gel: number;
    }>(
      `SELECT u.id AS user_id,
              m.member_name,
              m.tier_id,
              m.tier_title,
              m.monthly_gel
       FROM memberships m
       LEFT JOIN users u ON LOWER(u.email) = LOWER(m.member_email)
       WHERE m.creator_id = $1 AND m.status = 'active'
       ORDER BY m.monthly_gel DESC, m.created_at DESC`,
      [creatorId]
    ),
  ]);

  const clubTierByUserId = new Map<string, 'bronze' | 'silver' | 'gold'>();
  const clubTierByNameLower = new Map<string, 'bronze' | 'silver' | 'gold'>();
  const displayNameByUserId = new Map<string, string>();
  for (const m of memRes.rows) {
    const level = resolveClubLevel(m.tier_id, m.tier_title, Number(m.monthly_gel) || 0);
    if (m.user_id && !clubTierByUserId.has(m.user_id)) {
      clubTierByUserId.set(m.user_id, level);
    }
    const lowerName = (m.member_name || '').trim().toLowerCase();
    if (lowerName && !clubTierByNameLower.has(lowerName)) {
      clubTierByNameLower.set(lowerName, level);
    }
    if (m.user_id && m.member_name?.trim() && !displayNameByUserId.has(m.user_id)) {
      displayNameByUserId.set(m.user_id, m.member_name.trim());
    }
  }

  return aggregateTopDonors(res.rows, {
    limit,
    clubTierByUserId,
    clubTierByNameLower,
    displayNameByUserId,
  });
}

