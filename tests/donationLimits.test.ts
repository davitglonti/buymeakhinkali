import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMinDishQty,
  computeMinKhinkaliCount,
  computePresetCounts,
} from '../src/utils/donationLimits.ts';

describe('donationLimits', () => {
  it('preserves default [1, 3, 5] presets when minimum is 1 GEL', () => {
    assert.equal(computeMinKhinkaliCount(1, 1), 1);
    assert.deepEqual(computePresetCounts(1, 1), [1, 3, 5]);
    assert.equal(computeMinKhinkaliCount(1, 3), 1);
    assert.deepEqual(computePresetCounts(1, 3), [1, 3, 5]);
  });

  it('scales khinkali count up using ceil so total always meets minimum', () => {
    assert.equal(computeMinKhinkaliCount(10, 1), 10);
    assert.deepEqual(computePresetCounts(10, 1), [10, 20, 30]);

    assert.equal(computeMinKhinkaliCount(10, 3), 4); // 4 * 3 = 12 >= 10
    assert.deepEqual(computePresetCounts(10, 3), [4, 8, 12]);

    assert.equal(computeMinKhinkaliCount(9, 3), 3); // exact fit: 3 * 3 = 9
    assert.deepEqual(computePresetCounts(9, 3), [3, 6, 9]);
  });

  it('computes minimum quantity for supra dishes below minimum donation', () => {
    assert.equal(computeMinDishQty(10, 3), 4);
    assert.equal(computeMinDishQty(10, 5), 2);
    assert.equal(computeMinDishQty(10, 15), 1);
    assert.equal(computeMinDishQty(1, 5), 1);
  });
});
