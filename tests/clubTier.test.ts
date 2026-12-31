import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClubDiscount,
  CLUB_TIER_META,
  getClubTierLevel,
  getGreetingDiscountPct,
} from '../src/utils/clubTier';
import { isClubOnlyGif } from '../src/data/gifLibrary';

describe('clubTier hierarchy', () => {
  it('resolves gold, silver, bronze, and null levels accurately', () => {
    assert.equal(getClubTierLevel({ tierId: 'club-30' }), 'gold');
    assert.equal(getClubTierLevel({ tierTitle: 'VIP სუფრის წევრი' }), 'gold');
    assert.equal(getClubTierLevel({ monthlyGel: 25 }), 'gold');

    assert.equal(getClubTierLevel({ tierId: 'club-15' }), 'silver');
    assert.equal(getClubTierLevel({ tierTitle: 'ფანი' }), 'silver');
    assert.equal(getClubTierLevel({ monthlyGel: 15 }), 'silver');

    assert.equal(getClubTierLevel({ tierId: 'club-5' }), 'bronze');
    assert.equal(getClubTierLevel({ tierTitle: 'მეგობარი' }), 'bronze');
    assert.equal(getClubTierLevel({ isClubMember: true }), 'bronze');

    assert.equal(getClubTierLevel({}), null);
  });

  it('orders tiers gold > silver > bronze for credits roll', () => {
    assert.ok(CLUB_TIER_META.gold.sortOrder < CLUB_TIER_META.silver.sortOrder);
    assert.ok(CLUB_TIER_META.silver.sortOrder < CLUB_TIER_META.bronze.sortOrder);
  });

  it('computes greeting discounts correctly', () => {
    assert.equal(getGreetingDiscountPct('bronze'), 5);
    assert.equal(getGreetingDiscountPct('silver'), 15);
    assert.equal(getGreetingDiscountPct('gold'), 25);
    assert.equal(getGreetingDiscountPct(null), 0);

    assert.equal(applyClubDiscount(100, 'bronze'), 95);
    assert.equal(applyClubDiscount(100, 'silver'), 85);
    assert.equal(applyClubDiscount(100, 'gold'), 75);
    assert.equal(applyClubDiscount(100, null), 100);
    assert.equal(applyClubDiscount(1, 'gold'), 1);
  });
});

describe('club-only GIF stickers', () => {
  it('identifies exclusive club presets and allows regular presets', () => {
    assert.equal(isClubOnlyGif('preset:club_gold'), true);
    assert.equal(isClubOnlyGif('preset:club_diamond'), true);
    assert.equal(isClubOnlyGif('preset:club_khinkali'), true);
    assert.equal(isClubOnlyGif('preset:club_sparkles'), true);

    assert.equal(isClubOnlyGif('preset:party'), false);
    assert.equal(isClubOnlyGif('preset:fire'), false);
    assert.equal(isClubOnlyGif(''), false);
  });
});
