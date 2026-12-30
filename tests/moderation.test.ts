import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowedGifUrl,
  parseBlockedWords,
  sanitizeDonationText,
} from '../server/moderation';

describe('moderation: parseBlockedWords', () => {
  it('splits on commas, semicolons, and newlines, deduplicates, and lowercases', () => {
    const result = parseBlockedWords('Spam, BadWord\nbadword; x; test');
    assert.deepEqual(result, ['spam', 'badword', 'test']);
  });

  it('returns empty array for null/empty input', () => {
    assert.deepEqual(parseBlockedWords(''), []);
    assert.deepEqual(parseBlockedWords(null), []);
  });
});

describe('moderation: sanitizeDonationText', () => {
  it('returns clean text unchanged and unflagged', () => {
    const res = sanitizeDonationText('გაუმარჯოს, მაგარი სტრიმია!', {
      profanityFilterEnabled: true,
      blockLinks: true,
      collapseSpam: true,
    });
    assert.equal(res.flagged, false);
    assert.deepEqual(res.matchedReasons, []);
    assert.equal(res.text, 'გაუმარჯოს, მაგარი სტრიმია!');
  });

  it('masks built-in Georgian, English, and Russian profanity', () => {
    const ka = sanitizeDonationText('ეს რა ბოზობაა', { profanityFilterEnabled: true });
    assert.equal(ka.flagged, true);
    assert.ok(ka.matchedReasons.includes('profanity'));
    assert.ok(ka.text.includes('***'));

    const en = sanitizeDonationText('what the Fuck man', { profanityFilterEnabled: true });
    assert.equal(en.flagged, true);
    assert.equal(en.text, 'what the *** man');

    const ru = sanitizeDonationText('ну ты сука', { profanityFilterEnabled: true });
    assert.equal(ru.flagged, true);
    assert.equal(ru.text, 'ну ты ***');
  });

  it('masks creator custom blocked words', () => {
    const res = sanitizeDonationText('მოდი სკამზე დაჯექი scamlink', {
      profanityFilterEnabled: true,
      customBlockedWords: ['scamlink'],
    });
    assert.equal(res.flagged, true);
    assert.ok(res.text.includes('***'));
    assert.ok(!res.text.toLowerCase().includes('scamlink'));
  });

  it('respects profanityFilterEnabled = false', () => {
    const res = sanitizeDonationText('fuck test', {
      profanityFilterEnabled: false,
      blockLinks: false,
    });
    assert.equal(res.flagged, false);
    assert.equal(res.text, 'fuck test');
  });

  it('blocks links when blockLinks is enabled', () => {
    const res = sanitizeDonationText('ნახეთ https://evil.example.com/phish ახლა', {
      blockLinks: true,
    });
    assert.equal(res.flagged, true);
    assert.ok(res.matchedReasons.includes('link'));
    assert.ok(res.text.includes('[ბმული დაბლოკილია]'));
    assert.ok(!res.text.includes('evil.example.com'));
  });

  it('collapses extreme repeated-character spam', () => {
    const res = sanitizeDonationText('აააააააააა მაგარიააააააა', {
      collapseSpam: true,
    });
    assert.equal(res.text, 'ააა მაგარიააა');
  });
});

describe('moderation: isAllowedGifUrl', () => {
  it('allows empty value and valid preset stickers even when external GIFs are disabled', () => {
    assert.deepEqual(isAllowedGifUrl('', false), { ok: true });
    assert.deepEqual(isAllowedGifUrl('preset:khinkali_dance', false), { ok: true });
  });

  it('blocks external URLs when allowExternalGifs is false', () => {
    const res = isAllowedGifUrl('https://media.giphy.com/media/abc/giphy.gif', false);
    assert.equal(res.ok, false);
    assert.ok(res.error);
  });

  it('allows Giphy, Tenor, and Imgur hosts when allowExternalGifs is true', () => {
    assert.equal(isAllowedGifUrl('https://media.giphy.com/media/abc/giphy.gif', true).ok, true);
    assert.equal(isAllowedGifUrl('https://media.tenor.com/abc/tenor.gif', true).ok, true);
    assert.equal(isAllowedGifUrl('https://i.imgur.com/abc.gif', true).ok, true);
  });

  it('rejects untrusted hosts and non-http protocols', () => {
    assert.equal(isAllowedGifUrl('https://evil.site/banner.gif', true).ok, false);
    assert.equal(isAllowedGifUrl('javascript:alert(1)', true).ok, false);
    assert.equal(isAllowedGifUrl('not-a-url', true).ok, false);
  });
});
