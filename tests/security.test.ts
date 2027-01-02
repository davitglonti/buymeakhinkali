import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { resolveClientIp } from '../server/rateLimit';
import { hashResetToken } from '../server/auth';
import {
  loginSchema,
  MIN_PASSWORD_LENGTH,
  passwordChangeSchema,
  resetPasswordSchema,
  signupSchema,
} from '../server/validation';
import { detectImageFormat, sanitizeAvatarImage } from '../server/uploadSecurity';

describe('security: resolveClientIp', () => {
  it('ignores X-Forwarded-For when direct connection is not a trusted proxy', () => {
    const ip = resolveClientIp({
      remoteAddress: '203.0.113.50',
      xForwardedFor: '1.2.3.4',
      xRealIp: '5.6.7.8',
      trustProxyMode: 'auto',
    });
    assert.equal(ip, '203.0.113.50');
  });

  it('extracts rightmost untrusted IP when behind loopback proxy (defeats XFF spoofing)', () => {
    const ip = resolveClientIp({
      remoteAddress: '127.0.0.1',
      xForwardedFor: '9.9.9.9, 198.51.100.42',
      trustProxyMode: 'auto',
    });
    assert.equal(ip, '198.51.100.42');
  });

  it('skips configured trusted proxy hops right-to-left', () => {
    const ip = resolveClientIp({
      remoteAddress: '10.0.0.1',
      xForwardedFor: '8.8.8.8, 198.51.100.77, 10.0.0.2',
      trustProxyMode: 'auto',
      trustedProxies: new Set(['10.0.0.1', '10.0.0.2']),
    });
    assert.equal(ip, '198.51.100.77');
  });

  it('uses X-Real-IP fallback when behind trusted proxy without XFF', () => {
    const ip = resolveClientIp({
      remoteAddress: '::ffff:127.0.0.1',
      xRealIp: '198.51.100.99',
      trustProxyMode: 'auto',
    });
    assert.equal(ip, '198.51.100.99');
  });

  it('ignores proxy headers when trustProxyMode is false', () => {
    const ip = resolveClientIp({
      remoteAddress: '127.0.0.1',
      xForwardedFor: '198.51.100.42',
      trustProxyMode: 'false',
    });
    assert.equal(ip, '127.0.0.1');
  });
});

describe('security: password rules', () => {
  it('requires at least 10 characters for signup, password change, and reset', () => {
    assert.equal(MIN_PASSWORD_LENGTH, 10);

    assert.equal(
      signupSchema.safeParse({
        email: 'user@example.com',
        password: 'short',
        slug: 'my-page',
      }).success,
      false
    );
    assert.equal(
      signupSchema.safeParse({
        email: 'user@example.com',
        password: '123456789',
        slug: 'my-page',
      }).success,
      false
    );
    assert.equal(
      signupSchema.safeParse({
        email: 'user@example.com',
        password: 'StrongPass10!',
        slug: 'my-page',
      }).success,
      true
    );

    assert.equal(
      passwordChangeSchema.safeParse({
        currentPassword: 'old',
        newPassword: 'short',
      }).success,
      false
    );
    assert.equal(
      passwordChangeSchema.safeParse({
        currentPassword: 'old',
        newPassword: 'NewStrongPassword12!',
      }).success,
      true
    );

    assert.equal(
      resetPasswordSchema.safeParse({
        token: 'a'.repeat(32),
        newPassword: 'short',
      }).success,
      false
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: 'a'.repeat(32),
        newPassword: 'ResetStrongPassword!',
      }).success,
      true
    );
  });

  it('keeps login accepting existing shorter passwords while bounding max length', () => {
    assert.equal(
      loginSchema.safeParse({
        email: 'user@example.com',
        password: 'legacy',
      }).success,
      true
    );
    assert.equal(
      loginSchema.safeParse({
        email: 'user@example.com',
        password: 'x'.repeat(200),
      }).success,
      false
    );
  });
});

describe('security: password reset token hashing', () => {
  it('produces a deterministic 64-char SHA-256 hex digest different from plaintext', () => {
    const raw = 'f'.repeat(64);
    const h1 = hashResetToken(raw);
    const h2 = hashResetToken(raw);
    assert.equal(h1, h2);
    assert.match(h1, /^[a-f0-9]{64}$/);
    assert.notEqual(h1, raw);
  });
});

describe('security: avatar magic bytes & re-encoding', () => {
  it('rejects SVG/HTML/text masquerading as images', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    assert.equal(detectImageFormat(svg), null);
    await assert.rejects(() => sanitizeAvatarImage(svg), /INVALID_IMAGE_SIGNATURE/);
  });

  it('rejects fake PNG signature with corrupt body', async () => {
    const fakePng = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from('not-really-a-png-payload-123456'),
    ]);
    assert.equal(detectImageFormat(fakePng), 'png');
    await assert.rejects(() => sanitizeAvatarImage(fakePng));
  });

  it('validates and re-encodes a real PNG into clean WebP', async () => {
    const realPng = await sharp({
      create: { width: 16, height: 16, channels: 4, background: { r: 200, g: 49, b: 43, alpha: 1 } },
    })
      .png()
      .toBuffer();

    assert.equal(detectImageFormat(realPng), 'png');
    const result = await sanitizeAvatarImage(realPng);
    assert.equal(result.ext, 'webp');
    assert.equal(result.mimeType, 'image/webp');
    assert.equal(detectImageFormat(result.buffer), 'webp');
  });

  it('validates and re-encodes a real GIF keeping GIF format', async () => {
    const realGif = await sharp({
      create: { width: 12, height: 12, channels: 4, background: { r: 242, g: 169, b: 59, alpha: 1 } },
    })
      .gif()
      .toBuffer();

    assert.equal(detectImageFormat(realGif), 'gif');
    const result = await sanitizeAvatarImage(realGif);
    assert.equal(result.ext, 'gif');
    assert.equal(result.mimeType, 'image/gif');
    assert.equal(detectImageFormat(result.buffer), 'gif');
  });
});
