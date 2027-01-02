import sharp from 'sharp';

// Keep libvips memory footprint small for constrained VMs
sharp.cache(false);
sharp.concurrency(1);

export type AllowedImageFormat = 'png' | 'jpeg' | 'webp' | 'gif';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MAX_INPUT_PIXELS = 4096 * 4096;
const MAX_AVATAR_DIMENSION = 512;

/**
 * Inspects file magic bytes (signatures) rather than trusting client-supplied MIME types or extensions.
 */
export function detectImageFormat(buffer: Buffer): AllowedImageFormat | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // GIF: GIF87a or GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return 'gif';
  }

  // WebP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }

  return null;
}

export interface SanitizedAvatar {
  buffer: Buffer;
  ext: 'webp' | 'gif';
  mimeType: 'image/webp' | 'image/gif';
}

/**
 * Validates magic bytes, decodes the image strictly via sharp (rejecting corrupt/polyglot payloads
 * and decompression bombs), strips all metadata, resizes within 512x512, and re-encodes cleanly.
 */
export async function sanitizeAvatarImage(raw: Buffer): Promise<SanitizedAvatar> {
  if (raw.length === 0) {
    throw new Error('EMPTY_FILE');
  }
  if (raw.length > MAX_AVATAR_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }

  const detected = detectImageFormat(raw);
  if (!detected) {
    throw new Error('INVALID_IMAGE_SIGNATURE');
  }

  if (detected === 'gif') {
    const out = await sharp(raw, {
      animated: true,
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: 'error',
    })
      .resize(MAX_AVATAR_DIMENSION, MAX_AVATAR_DIMENSION, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .gif()
      .toBuffer();

    return { buffer: out, ext: 'gif', mimeType: 'image/gif' };
  }

  const out = await sharp(raw, {
    limitInputPixels: MAX_INPUT_PIXELS,
    failOn: 'error',
  })
    .rotate()
    .resize(MAX_AVATAR_DIMENSION, MAX_AVATAR_DIMENSION, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();

  return { buffer: out, ext: 'webp', mimeType: 'image/webp' };
}
