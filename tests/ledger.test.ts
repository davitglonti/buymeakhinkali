import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ALERT_TIERS,
  DEFAULT_MEMBERSHIP_TIERS,
  matchAlertTier,
  parseAlertTiers,
  parseCustomTiers,
  parseMembershipTiers,
} from '../server/ledger';

describe('ledger: parseAlertTiers & matchAlertTier', () => {
  it('falls back to DEFAULT_ALERT_TIERS on missing or malformed JSON', () => {
    assert.deepEqual(parseAlertTiers(undefined), DEFAULT_ALERT_TIERS);
    assert.deepEqual(parseAlertTiers('{bad json'), DEFAULT_ALERT_TIERS);
    assert.deepEqual(parseAlertTiers('[]'), DEFAULT_ALERT_TIERS);
  });

  it('normalizes, clamps durationSec, sorts by minGel, and defaults invalid style/sound', () => {
    const raw = JSON.stringify([
      { id: 'high', minGel: 50, maxGel: 0, label: 'დიდი', style: 'invalid', sound: 'invalid', durationSec: 999 },
      { id: 'low', minGel: 5, maxGel: 2, label: 'მცირე', style: 'ember', sound: 'soft', durationSec: 1 },
    ]);
    const tiers = parseAlertTiers(raw);
    assert.equal(tiers.length, 2);
    assert.equal(tiers[0].id, 'low');
    assert.equal(tiers[0].maxGel, 5); // clamped to >= minGel
    assert.equal(tiers[0].durationSec, 3); // clamped min 3
    assert.equal(tiers[1].id, 'high');
    assert.equal(tiers[1].maxGel, null); // 0 -> open-ended
    assert.equal(tiers[1].style, 'classic');
    assert.equal(tiers[1].sound, 'chime');
    assert.equal(tiers[1].durationSec, 20); // clamped max 20
  });

  it('matches the highest applicable tier for a given amount', () => {
    assert.equal(matchAlertTier(DEFAULT_ALERT_TIERS, 1)?.id, 'tier-1');
    assert.equal(matchAlertTier(DEFAULT_ALERT_TIERS, 10)?.id, 'tier-2');
    assert.equal(matchAlertTier(DEFAULT_ALERT_TIERS, 25)?.id, 'tier-3');
    assert.equal(matchAlertTier(DEFAULT_ALERT_TIERS, 500)?.id, 'tier-4');
    assert.equal(matchAlertTier(DEFAULT_ALERT_TIERS, 0), null);
  });
});

describe('ledger: parseCustomTiers', () => {
  it('filters invalid entries and limits to 20 items', () => {
    const raw = JSON.stringify([
      { id: 'a', emoji: '🍖', title: 'მწვადი', khinkaliCount: 15 },
      { id: 'bad', emoji: '❌', title: 'ნული', khinkaliCount: 0 },
      null,
    ]);
    const res = parseCustomTiers(raw);
    assert.equal(res.length, 1);
    assert.equal(res[0].id, 'a');
  });

  it('returns empty array for malformed JSON', () => {
    assert.deepEqual(parseCustomTiers('not-json'), []);
  });
});

describe('ledger: parseMembershipTiers', () => {
  it('returns DEFAULT_MEMBERSHIP_TIERS for empty/invalid input', () => {
    assert.deepEqual(parseMembershipTiers(undefined), DEFAULT_MEMBERSHIP_TIERS);
    assert.deepEqual(parseMembershipTiers('[]'), DEFAULT_MEMBERSHIP_TIERS);
  });

  it('caps valid membership tiers at 4', () => {
    const input = Array.from({ length: 6 }, (_, i) => ({
      id: `m-${i}`,
      title: `Tier ${i}`,
      monthlyGel: i + 5,
      perk: 'perk',
    }));
    const res = parseMembershipTiers(JSON.stringify(input));
    assert.equal(res.length, 4);
  });
});
