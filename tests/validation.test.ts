import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  alertTiersUpdateSchema,
  checkoutSchema,
  goalCreateSchema,
  moderationSettingsSchema,
  normalizeSlug,
  parseYouTubeUrl,
  RESERVED_SLUGS,
  transliterateGeorgian,
} from '../server/validation';

describe('validation: normalizeSlug & transliterateGeorgian', () => {
  it('transliterates Georgian text to Latin', () => {
    assert.equal(transliterateGeorgian('ლუკა'), 'luka');
    assert.equal(transliterateGeorgian('ხინკალი'), 'khinkali');
    assert.equal(transliterateGeorgian('შოთა'), 'shota');
  });

  it('strips domain prefixes and normalizes separators', () => {
    assert.equal(normalizeSlug('https://buymeakhinkali.ge/Luka_Dev!'), 'luka_dev');
    assert.equal(normalizeSlug('buymeakhinkali.ge/გიორგი მაგარი'), 'giorgi-magari');
    assert.equal(normalizeSlug('///---test-slug---'), 'test-slug');
  });

  it('reserves critical system routes', () => {
    for (const slug of ['admin', 'api', 'auth', 'dashboard', 'overlay', 'authors']) {
      assert.equal(RESERVED_SLUGS.has(slug), true, `expected ${slug} to be reserved`);
    }
  });
});

describe('validation: parseYouTubeUrl', () => {
  it('parses watch, youtu.be, shorts, embed, and live URLs', () => {
    const id = 'dQw4w9WgXcQ';
    assert.equal(parseYouTubeUrl(`https://www.youtube.com/watch?v=${id}`)?.videoId, id);
    assert.equal(parseYouTubeUrl(`https://youtu.be/${id}?t=90`)?.startSeconds, 90);
    assert.equal(parseYouTubeUrl(`https://youtube.com/shorts/${id}`)?.videoId, id);
    assert.equal(parseYouTubeUrl(`https://www.youtube.com/embed/${id}`)?.videoId, id);
    assert.equal(parseYouTubeUrl(`https://www.youtube.com/live/${id}?t=1m30s`)?.startSeconds, 90);
  });

  it('returns null for invalid or non-YouTube URLs', () => {
    assert.equal(parseYouTubeUrl(''), null);
    assert.equal(parseYouTubeUrl('https://vimeo.com/123456789'), null);
    assert.equal(parseYouTubeUrl('https://youtube.com/watch?v=short'), null);
  });
});

describe('validation: Zod schemas', () => {
  it('validates checkoutSchema with defaults and rejects invalid gifUrl', () => {
    const ok = checkoutSchema.safeParse({ khinkaliCount: 5, supporterName: 'გიო' });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.simulateOutcome, 'paid');
      assert.equal(ok.data.gifUrl, '');
    }

    const badGif = checkoutSchema.safeParse({ khinkaliCount: 2, gifUrl: 'ftp://evil/x.gif' });
    assert.equal(badGif.success, false);

    const badCount = checkoutSchema.safeParse({ khinkaliCount: 0 });
    assert.equal(badCount.success, false);
  });

  it('validates goalCreateSchema', () => {
    const ok = goalCreateSchema.safeParse({ title: 'ახალი მიკროფონი', targetAmount: 200 });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.unit, 'ხინკალი');
      assert.equal(ok.data.theme, 'classic');
    }

    const bad = goalCreateSchema.safeParse({ title: 'a', targetAmount: 0 });
    assert.equal(bad.success, false);
  });

  it('validates alertTiersUpdateSchema', () => {
    const ok = alertTiersUpdateSchema.safeParse({
      alertTiers: [
        {
          id: 't1',
          minGel: 1,
          maxGel: 10,
          label: 'მცირე',
          style: 'emerald',
          sound: 'chime',
          durationSec: 6,
        },
        {
          id: 't2',
          minGel: 11,
          maxGel: null,
          label: 'VIP',
          style: 'gold',
          sound: 'epic',
          durationSec: 12,
        },
      ],
    });
    assert.equal(ok.success, true);

    const empty = alertTiersUpdateSchema.safeParse({ alertTiers: [] });
    assert.equal(empty.success, false);
  });

  it('validates moderationSettingsSchema', () => {
    const ok = moderationSettingsSchema.safeParse({
      profanityFilterEnabled: true,
      blockedWords: 'bad, worse',
      alertModerationEnabled: false,
      allowExternalGifs: true,
      blockLinksInMessages: true,
    });
    assert.equal(ok.success, true);
  });
});
