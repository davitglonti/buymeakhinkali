import type { ReactNode } from 'react';
import {
  BRAND_EMOJI_BY_ID,
  BRAND_EMOJI_BY_SHORTCODE,
  BRAND_EMOJIS,
  checkMessageEmojiAccess,
  extractShortcodes,
  matchBrandEmojiForLabel,
  type BrandEmojiDef,
  type BrandEmojiId,
} from '../data/brandEmojiMeta';

export {
  BRAND_EMOJIS,
  BRAND_EMOJI_BY_ID,
  BRAND_EMOJI_BY_SHORTCODE,
  checkMessageEmojiAccess,
  extractShortcodes,
  matchBrandEmojiForLabel,
  type BrandEmojiDef,
  type BrandEmojiId,
};

interface BrandEmojiProps {
  id: BrandEmojiId;
  size?: number;
  hiRes?: boolean;
  className?: string;
}

export function BrandEmoji({ id, size = 22, hiRes = false, className = '' }: BrandEmojiProps) {
  const def = BRAND_EMOJI_BY_ID[id];
  if (!def) return null;
  return (
    <img
      src={hiRes ? def.png512 : def.webp}
      alt={def.label}
      title={def.label}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Renders text containing `:shortcode:` tokens with crisp inline Georgian brand emojis */
export function renderMessageWithEmojis(text: string | null | undefined, size = 22): ReactNode {
  if (!text) return null;
  const parts = text.split(/(:[a-z0-9_]+:)/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    const def = BRAND_EMOJI_BY_SHORTCODE[part.toLowerCase()];
    if (!def) return part;
    return (
      <img
        key={idx}
        src={def.webp}
        alt={def.label}
        title={def.label}
        width={size}
        height={size}
        loading="lazy"
        className="inline-block align-text-bottom mx-[2px] select-none object-contain"
        style={{ width: size, height: size }}
      />
    );
  });
}
