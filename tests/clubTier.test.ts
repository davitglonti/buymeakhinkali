import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClubDiscount,
  CLUB_TIER_META,
  getClubTierLevel,
  getGreetingDiscountPct,
} from '../src/utils/clubTier';
import { isClubOnlyGif, isProOnlyGif } from '../src/data/gifLibrary';
import { checkMessageEmojiAccess } from '../src/data/brandEmojiMeta';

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

describe('club-only & PRO-only GIF stickers', () => {
  it('identifies exclusive club presets and allows regular presets', () => {
    assert.equal(isClubOnlyGif('preset:club_gold'), true);
    assert.equal(isClubOnlyGif('preset:club_diamond'), true);
    assert.equal(isClubOnlyGif('preset:club_khinkali'), true);
    assert.equal(isClubOnlyGif('preset:club_sparkles'), true);
    assert.equal(isClubOnlyGif('preset:supra'), true);
    assert.equal(isClubOnlyGif('preset:khinkali_cool'), true);

    assert.equal(isClubOnlyGif('preset:khinkali'), false);
    assert.equal(isClubOnlyGif('preset:gaumarjos'), false);
    assert.equal(isClubOnlyGif(''), false);
  });

  it('identifies PRO/VIP-only animated GIFs strictly', () => {
    assert.equal(isProOnlyGif('preset:tamada'), true);
    assert.equal(isProOnlyGif('preset:khinkali_fire'), true);
    assert.equal(isProOnlyGif('preset:pro_golden_khinkali'), true);
    assert.equal(isProOnlyGif('preset:pro_vip_party'), true);
    assert.equal(isProOnlyGif('preset:pro_tamada_toast'), true);
    assert.equal(isProOnlyGif('preset:pro_king_kantsi'), true);

    // Club-only non-PRO presets should NOT require gold/PRO
    assert.equal(isProOnlyGif('preset:supra'), false);
    assert.equal(isProOnlyGif('preset:khinkali_cool'), false);
    // Free presets should NOT require PRO
    assert.equal(isProOnlyGif('preset:khinkali'), false);
  });
});

describe('message emoji shortcode gating', () => {
  it('allows free emojis for everyone and restricts club/pro shortcodes by tier', () => {
    assert.equal(checkMessageEmojiAccess('მაგარი ხარ :khinkali: :gaumarjos:', null).ok, true);

    const clubGuest = checkMessageEmojiAccess('ქეიფი! :supra:', null);
    assert.equal(clubGuest.ok, false);
    if (!clubGuest.ok) assert.equal(clubGuest.tierRequired, 'club');

    assert.equal(checkMessageEmojiAccess('ქეიფი! :supra:', 'bronze').ok, true);
    assert.equal(checkMessageEmojiAccess('მაგარია :khinkali_cool:', 'silver').ok, true);

    const proSilver = checkMessageEmojiAccess('თამადა :tamada:', 'silver');
    assert.equal(proSilver.ok, false);
    if (!proSilver.ok) assert.equal(proSilver.tierRequired, 'pro');

    assert.equal(checkMessageEmojiAccess('ცეცხლი :khinkali_fire: :tamada:', 'gold').ok, true);
    assert.equal(checkMessageEmojiAccess('უცნობი :custom_unknown:', null).ok, true);
  });
});
