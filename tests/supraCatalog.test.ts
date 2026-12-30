import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findSupraDish,
  isTamadaVip,
  SUPRA_BY_ID,
  SUPRA_DISHES,
} from '../src/data/supraCatalog';

describe('supraCatalog', () => {
  it('has 20 unique dishes with Tamada VIP listed first', () => {
    assert.equal(SUPRA_DISHES.length, 20);
    const ids = new Set(SUPRA_DISHES.map((d) => d.id));
    assert.equal(ids.size, 20);
    assert.equal(SUPRA_DISHES[0].id, 'tamada');
    assert.equal(SUPRA_DISHES[0].isVip, true);
    assert.equal(SUPRA_BY_ID.tamada.defaultKhinkali, 250);
  });

  it('finds dishes by exact id, name, quantity-prefixed label, and alias', () => {
    assert.equal(findSupraDish('mtsvadi')?.id, 'mtsvadi');
    assert.equal(findSupraDish('ლობიანი')?.id, 'lobiani');
    assert.equal(findSupraDish('3 × მწვადი')?.id, 'mtsvadi');
    assert.equal(findSupraDish('აჭარული ხაჭაპური')?.id, 'khachapuri');
    assert.equal(findSupraDish('სადღეგრძელო')?.id, 'tamada');
    assert.equal(findSupraDish('ხინკალი'), undefined);
    assert.equal(findSupraDish(''), undefined);
  });

  it('detects Tamada VIP by label or amount threshold', () => {
    assert.equal(isTamadaVip('თამადის სადღეგრძელო', 50), true);
    assert.equal(isTamadaVip('VIP Tamada', 10), true);
    assert.equal(isTamadaVip('მწვადი', 250), true);
    assert.equal(isTamadaVip('ლობიანი', 12), false);
  });
});
