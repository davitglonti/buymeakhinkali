import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aggregateTopDonors, isAnonymousSupporterName } from '../server/ledger';

describe('topDonors aggregation', () => {
  it('detects anonymous supporter names safely', () => {
    assert.equal(isAnonymousSupporterName(''), true);
    assert.equal(isAnonymousSupporterName('  '), true);
    assert.equal(isAnonymousSupporterName('ანონიმური'), true);
    assert.equal(isAnonymousSupporterName('Anonymous'), true);
    assert.equal(isAnonymousSupporterName('Dglonti'), false);
  });

  it('excludes anonymous donations from leaderboard and merges logged-in user by ID', () => {
    const clubByUser = new Map<string, 'bronze' | 'silver' | 'gold'>([['u-1', 'gold']]);
    const displayNameByUser = new Map<string, string>([['u-1', 'Dglonti']]);

    const result = aggregateTopDonors(
      [
        {
          supporter_user_id: null,
          supporter_name: 'ანონიმური',
          khinkali_count: 100,
          amount_gel: 100,
          tier_label: '',
        },
        {
          supporter_user_id: 'u-1',
          supporter_name: 'დათო',
          khinkali_count: 51,
          amount_gel: 51,
          tier_label: 'ტარხუნა',
        },
        {
          supporter_user_id: 'u-1',
          supporter_name: 'Dglonti',
          khinkali_count: 50,
          amount_gel: 50,
          tier_label: '👑 VIP სუფრის წევრი (50 ₾/თვე)',
        },
        {
          supporter_user_id: null,
          supporter_name: 'გიო',
          khinkali_count: 20,
          amount_gel: 20,
          tier_label: '',
        },
      ],
      {
        limit: 5,
        clubTierByUserId: clubByUser,
        displayNameByUserId: displayNameByUser,
      }
    );

    assert.equal(result.length, 2);
    assert.equal(result[0].name, 'Dglonti');
    assert.equal(result[0].totalGel, 101);
    assert.equal(result[0].donationsCount, 2);
    assert.equal(result[0].clubTier, 'gold');
    assert.equal(result[1].name, 'გიო');
    assert.equal(result[1].totalGel, 20);
  });

  it('merges guest named donations case-insensitively', () => {
    const result = aggregateTopDonors([
      { supporter_user_id: null, supporter_name: 'Nika', khinkali_count: 10, amount_gel: 10, tier_label: '' },
      { supporter_user_id: null, supporter_name: 'nika', khinkali_count: 15, amount_gel: 15, tier_label: 'ლობიანი' },
    ]);

    assert.equal(result.length, 1);
    assert.equal(result[0].totalGel, 25);
    assert.equal(result[0].donationsCount, 2);
  });
});
