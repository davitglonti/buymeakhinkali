import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALERT_GAP_MS,
  ALERT_MIN_SECONDS,
  ALERT_REGULAR_MAX_SECONDS,
  ALERT_VIP_MAX_SECONDS,
  ALERT_VIP_MIN_SECONDS,
  computeAlertDurationMs,
  computeReadableCharCount,
  getAlertQueuePriority,
  getMessageMaxLength,
  insertAlertByPriority,
  MESSAGE_MAX_LENGTH,
} from '../src/utils/alertTiming';

describe('alertTiming', () => {
  it('enforces minimum 7 seconds for short regular messages', () => {
    assert.equal(computeAlertDurationMs({ message: 'გაუმარჯოს!' }), ALERT_MIN_SECONDS * 1000);
    assert.equal(
      computeAlertDurationMs({ message: 'ჰი', tierDurationSec: 5 }),
      ALERT_MIN_SECONDS * 1000
    );
  });

  it('scales duration with readable character count and caps regular alerts at 18s', () => {
    const medium = computeAlertDurationMs({ message: 'ა'.repeat(104) }); // 3 + 8 = 11s
    assert.equal(medium, 11000);

    const long = computeAlertDurationMs({ message: 'ა'.repeat(300) });
    assert.equal(long, ALERT_REGULAR_MAX_SECONDS * 1000);
  });

  it('strips emoji shortcodes when measuring readable length', () => {
    assert.equal(computeReadableCharCount('გამარჯობა :gaumarjos: :khinkali:'), 9);
  });

  it('gives VIP/gold alerts +4s bonus, minimum 15s, and maximum 25s', () => {
    assert.equal(computeAlertDurationMs({ message: 'მადლობა!', isVip: true }), ALERT_VIP_MIN_SECONDS * 1000);
    assert.equal(computeAlertDurationMs({ message: 'ა'.repeat(130), clubTier: 'gold' }), 17000); // 3 + 10 + 4 = 17s
    assert.equal(computeAlertDurationMs({ message: 'ა'.repeat(400), isVip: true }), ALERT_VIP_MAX_SECONDS * 1000);
  });

  it('uses expected tier message length limits and gap constant', () => {
    assert.equal(getMessageMaxLength(null), MESSAGE_MAX_LENGTH.guest);
    assert.equal(getMessageMaxLength('bronze'), MESSAGE_MAX_LENGTH.club);
    assert.equal(getMessageMaxLength('silver'), MESSAGE_MAX_LENGTH.club);
    assert.equal(getMessageMaxLength('gold'), MESSAGE_MAX_LENGTH.vip);
    assert.equal(ALERT_GAP_MS, 1000);
  });

  it('orders queue by priority (VIP > silver > bronze > guest) preserving FIFO per tier', () => {
    const q: Array<{ id: string; isVip?: boolean; clubTier?: 'bronze' | 'silver' | 'gold' | null }> = [];
    const prio = (x: (typeof q)[number]) => getAlertQueuePriority(x);

    insertAlertByPriority(q, { id: 'g1' }, prio);
    insertAlertByPriority(q, { id: 'b1', clubTier: 'bronze' }, prio);
    insertAlertByPriority(q, { id: 'v1', isVip: true }, prio);
    insertAlertByPriority(q, { id: 's1', clubTier: 'silver' }, prio);
    insertAlertByPriority(q, { id: 'g2' }, prio);
    insertAlertByPriority(q, { id: 'v2', clubTier: 'gold' }, prio);

    assert.deepEqual(
      q.map((x) => x.id),
      ['v1', 'v2', 's1', 'b1', 'g1', 'g2']
    );
  });
});
