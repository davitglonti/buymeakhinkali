import type { ClubTierLevel } from './clubTier';

export const ALERT_MIN_SECONDS = 7;
export const ALERT_REGULAR_MAX_SECONDS = 18;
export const ALERT_VIP_MIN_SECONDS = 15;
export const ALERT_VIP_MAX_SECONDS = 25;
export const ALERT_VIP_BONUS_SECONDS = 4;
export const ALERT_CHARS_PER_SECOND = 13;
export const ALERT_REACTION_SECONDS = 3;
export const ALERT_GAP_MS = 1000;

export const MESSAGE_MAX_LENGTH = {
  guest: 180,
  club: 260,
  vip: 400,
} as const;

export function getMessageMaxLength(clubLevel?: ClubTierLevel | null): number {
  if (clubLevel === 'gold') return MESSAGE_MAX_LENGTH.vip;
  if (clubLevel === 'silver' || clubLevel === 'bronze') return MESSAGE_MAX_LENGTH.club;
  return MESSAGE_MAX_LENGTH.guest;
}

export function computeReadableCharCount(message?: string | null): number {
  if (!message) return 0;
  return message
    .replace(/:[a-z0-9_]+:/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim().length;
}

export function computeAlertDurationMs(opts: {
  message?: string | null;
  tierDurationSec?: number;
  isVip?: boolean;
  clubTier?: ClubTierLevel | null;
}): number {
  const vip = Boolean(opts.isVip || opts.clubTier === 'gold');
  const chars = computeReadableCharCount(opts.message);
  const readingSeconds = Math.ceil(ALERT_REACTION_SECONDS + chars / ALERT_CHARS_PER_SECOND);
  const tierFloor = Math.max(ALERT_MIN_SECONDS, Number(opts.tierDurationSec) || ALERT_MIN_SECONDS);

  if (vip) {
    const withBonus = Math.max(ALERT_VIP_MIN_SECONDS, readingSeconds + ALERT_VIP_BONUS_SECONDS);
    return Math.min(ALERT_VIP_MAX_SECONDS, withBonus) * 1000;
  }

  const seconds = Math.min(ALERT_REGULAR_MAX_SECONDS, Math.max(tierFloor, readingSeconds));
  return seconds * 1000;
}

export function getAlertQueuePriority(opts: {
  isVip?: boolean;
  clubTier?: ClubTierLevel | null;
}): number {
  if (opts.isVip || opts.clubTier === 'gold') return 3;
  if (opts.clubTier === 'silver') return 2;
  if (opts.clubTier === 'bronze') return 1;
  return 0;
}

export function insertAlertByPriority<T>(
  queue: T[],
  item: T,
  getPriority: (x: T) => number
): void {
  const itemPriority = getPriority(item);
  const insertAt = queue.findIndex((existing) => getPriority(existing) < itemPriority);
  if (insertAt === -1) {
    queue.push(item);
  } else {
    queue.splice(insertAt, 0, item);
  }
}
