/**
 * Pure helpers for creator-configured minimum donation amounts.
 * Shared between frontend (CreatorPage, ProfileEditPage) and backend (checkout).
 */

export function computeMinKhinkaliCount(minDonationGel: number, khinkaliPrice: number): number {
  const safeMin = Math.max(1, Math.floor(Number.isFinite(minDonationGel) ? minDonationGel : 1));
  const safePrice = Math.max(1, Math.floor(Number.isFinite(khinkaliPrice) ? khinkaliPrice : 1));
  return Math.max(1, Math.ceil(safeMin / safePrice));
}

export function computePresetCounts(minDonationGel: number, khinkaliPrice: number): number[] {
  const minCount = computeMinKhinkaliCount(minDonationGel, khinkaliPrice);
  if (minCount <= 1) {
    return [1, 3, 5];
  }
  return [minCount, minCount * 2, minCount * 3];
}

export function computeMinDishQty(minDonationGel: number, dishUnitGel: number): number {
  const safeMin = Math.max(1, Math.floor(Number.isFinite(minDonationGel) ? minDonationGel : 1));
  const safeUnit = Math.max(1, Math.floor(Number.isFinite(dishUnitGel) ? dishUnitGel : 1));
  return Math.max(1, Math.ceil(safeMin / safeUnit));
}
