import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toDativeName } from '../src/utils/georgianGrammar.ts';

describe('georgianGrammar: toDativeName', () => {
  it('appends ს directly for Georgian names', () => {
    assert.equal(toDativeName('ნიკა'), 'ნიკას');
    assert.equal(toDativeName('დავით'), 'დავითს');
    assert.equal(toDativeName('ნიკა მელაძე'), 'ნიკა მელაძეს');
  });

  it('uses a hyphen for Latin, numeric, or symbol endings', () => {
    assert.equal(toDativeName('Gegdav'), 'Gegdav-ს');
    assert.equal(toDativeName('Dglonti'), 'Dglonti-ს');
    assert.equal(toDativeName('Nika99'), 'Nika99-ს');
  });

  it('handles blank and padded strings cleanly', () => {
    assert.equal(toDativeName(''), '');
    assert.equal(toDativeName('   '), '');
    assert.equal(toDativeName('  Gegdav  '), 'Gegdav-ს');
  });
});
