export type ClubTierLevel = 'bronze' | 'silver' | 'gold';

export interface ClubTierMeta {
  level: ClubTierLevel;
  label: string;
  badge: string;
  avatarRingClass: string;
  badgeClass: string;
  greetingDiscountPct: number;
  qeifiPriority: number;
  sortOrder: number;
}

export const CLUB_TIER_META: Record<ClubTierLevel, ClubTierMeta> = {
  bronze: {
    level: 'bronze',
    label: 'მეგობარი',
    badge: '🥉 მეგობარი',
    avatarRingClass: 'ring-2 ring-[#b87333]',
    badgeClass: 'bg-[#f7ebe1] text-[#8a4f1f] border border-[#b87333]/40',
    greetingDiscountPct: 5,
    qeifiPriority: 1,
    sortOrder: 3,
  },
  silver: {
    level: 'silver',
    label: 'ფანი',
    badge: '🥈 ფანი',
    avatarRingClass: 'ring-2 ring-[#94a3b8]',
    badgeClass: 'bg-[#eef2f6] text-[#334155] border border-[#94a3b8]/60',
    greetingDiscountPct: 15,
    qeifiPriority: 2,
    sortOrder: 2,
  },
  gold: {
    level: 'gold',
    label: 'VIP წევრი',
    badge: '🥇 VIP',
    avatarRingClass: 'ring-2 ring-[#d49617] shadow-[0_0_12px_rgba(212,150,23,0.35)]',
    badgeClass: 'bg-gradient-to-r from-[#fff3d6] to-[#ffe19c] text-[#8c5d05] border border-[#d49617]/60',
    greetingDiscountPct: 25,
    qeifiPriority: 3,
    sortOrder: 1,
  },
};

export function getClubTierLevel(input: {
  tierId?: string | null;
  tierTitle?: string | null;
  tierLabel?: string | null;
  monthlyGel?: number | null;
  isClubMember?: boolean;
}): ClubTierLevel | null {
  const id = (input.tierId || '').trim().toLowerCase();
  const title = `${input.tierTitle || ''} ${input.tierLabel || ''}`.trim().toLowerCase();
  const monthly = Number(input.monthlyGel) || 0;

  if (
    id === 'club-30' ||
    title.includes('vip') ||
    title.includes('ოქრო') ||
    monthly >= 25
  ) {
    return 'gold';
  }

  if (
    id === 'club-15' ||
    title.includes('ფანი') ||
    title.includes('fan') ||
    title.includes('ვერცხლ') ||
    monthly >= 10
  ) {
    return 'silver';
  }

  if (
    id === 'club-5' ||
    title.includes('მეგობარ') ||
    title.includes('ბრინჯაო') ||
    monthly >= 1 ||
    input.isClubMember
  ) {
    return 'bronze';
  }

  return null;
}

export function getGreetingDiscountPct(level?: ClubTierLevel | null): number {
  if (!level) return 0;
  return CLUB_TIER_META[level].greetingDiscountPct;
}

export function applyClubDiscount(baseGel: number, level?: ClubTierLevel | null): number {
  const safeBase = Math.max(1, Math.round(baseGel));
  const pct = getGreetingDiscountPct(level);
  if (pct <= 0) return safeBase;
  return Math.max(1, Math.round(safeBase * (1 - pct / 100)));
}
