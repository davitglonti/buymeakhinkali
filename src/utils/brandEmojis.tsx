import type { ReactNode } from 'react';

export interface BrandEmojiDef {
  id:
    | 'khinkali'
    | 'kantsi'
    | 'acharuli'
    | 'churchkhela'
    | 'gaumarjos'
    | 'khinkali_love'
    | 'qvevri'
    | 'mtsvadi'
    | 'tamada'
    | 'khinkali_fire'
    | 'khinkali_cool'
    | 'supra';
  shortcode: string;
  label: string;
  category: 'food' | 'drink' | 'reaction' | 'culture';
  webp: string;
  png128: string;
  png512: string;
}

export const BRAND_EMOJIS: BrandEmojiDef[] = [
  {
    id: 'khinkali',
    shortcode: ':khinkali:',
    label: 'ხინკალი',
    category: 'food',
    webp: '/emojis/webp-128/khinkali.webp',
    png128: '/emojis/png-128/khinkali.png',
    png512: '/emojis/png-512/khinkali.png',
  },
  {
    id: 'khinkali_love',
    shortcode: ':khinkali_love:',
    label: 'ხინკალი გულით',
    category: 'reaction',
    webp: '/emojis/webp-128/khinkali_love.webp',
    png128: '/emojis/png-128/khinkali_love.png',
    png512: '/emojis/png-512/khinkali_love.png',
  },
  {
    id: 'gaumarjos',
    shortcode: ':gaumarjos:',
    label: 'გაუმარჯოს!',
    category: 'drink',
    webp: '/emojis/webp-128/gaumarjos.webp',
    png128: '/emojis/png-128/gaumarjos.png',
    png512: '/emojis/png-512/gaumarjos.png',
  },
  {
    id: 'acharuli',
    shortcode: ':acharuli:',
    label: 'აჭარული ხაჭაპური',
    category: 'food',
    webp: '/emojis/webp-128/acharuli.webp',
    png128: '/emojis/png-128/acharuli.png',
    png512: '/emojis/png-512/acharuli.png',
  },
  {
    id: 'mtsvadi',
    shortcode: ':mtsvadi:',
    label: 'მწვადი',
    category: 'food',
    webp: '/emojis/webp-128/mtsvadi.webp',
    png128: '/emojis/png-128/mtsvadi.png',
    png512: '/emojis/png-512/mtsvadi.png',
  },
  {
    id: 'kantsi',
    shortcode: ':kantsi:',
    label: 'ყანწი',
    category: 'drink',
    webp: '/emojis/webp-128/kantsi.webp',
    png128: '/emojis/png-128/kantsi.png',
    png512: '/emojis/png-512/kantsi.png',
  },
  {
    id: 'churchkhela',
    shortcode: ':churchkhela:',
    label: 'ჩურჩხელა',
    category: 'food',
    webp: '/emojis/webp-128/churchkhela.webp',
    png128: '/emojis/png-128/churchkhela.png',
    png512: '/emojis/png-512/churchkhela.png',
  },
  {
    id: 'qvevri',
    shortcode: ':qvevri:',
    label: 'ქვევრი',
    category: 'drink',
    webp: '/emojis/webp-128/qvevri.webp',
    png128: '/emojis/png-128/qvevri.png',
    png512: '/emojis/png-512/qvevri.png',
  },
  {
    id: 'tamada',
    shortcode: ':tamada:',
    label: 'თამადა',
    category: 'culture',
    webp: '/emojis/webp-128/tamada.webp',
    png128: '/emojis/png-128/tamada.png',
    png512: '/emojis/png-512/tamada.png',
  },
  {
    id: 'supra',
    shortcode: ':supra:',
    label: 'ქართული სუფრა',
    category: 'culture',
    webp: '/emojis/webp-128/supra.webp',
    png128: '/emojis/png-128/supra.png',
    png512: '/emojis/png-512/supra.png',
  },
  {
    id: 'khinkali_fire',
    shortcode: ':khinkali_fire:',
    label: 'ცეცხლოვანი ხინკალი',
    category: 'reaction',
    webp: '/emojis/webp-128/khinkali_fire.webp',
    png128: '/emojis/png-128/khinkali_fire.png',
    png512: '/emojis/png-512/khinkali_fire.png',
  },
  {
    id: 'khinkali_cool',
    shortcode: ':khinkali_cool:',
    label: 'მაგარი ხინკალი',
    category: 'reaction',
    webp: '/emojis/webp-128/khinkali_cool.webp',
    png128: '/emojis/png-128/khinkali_cool.png',
    png512: '/emojis/png-512/khinkali_cool.png',
  },
];

export const BRAND_EMOJI_BY_ID = Object.fromEntries(
  BRAND_EMOJIS.map((e) => [e.id, e])
) as Record<BrandEmojiDef['id'], BrandEmojiDef>;

export const BRAND_EMOJI_BY_SHORTCODE = Object.fromEntries(
  BRAND_EMOJIS.map((e) => [e.shortcode, e])
) as Record<string, BrandEmojiDef>;

export function matchBrandEmojiForLabel(label?: string | null): BrandEmojiDef | null {
  if (!label) return null;
  const s = label.toLowerCase();
  if (s.includes('თამადა')) return BRAND_EMOJI_BY_ID.tamada;
  if (s.includes('სადღეგრძელო') || s.includes('გაუმარჯოს')) return BRAND_EMOJI_BY_ID.gaumarjos;
  if (s.includes('აჭარული') || s.includes('ხაჭაპური')) return BRAND_EMOJI_BY_ID.acharuli;
  if (s.includes('მწვადი')) return BRAND_EMOJI_BY_ID.mtsvadi;
  if (s.includes('ყანწი')) return BRAND_EMOJI_BY_ID.kantsi;
  if (s.includes('ჩურჩხელა')) return BRAND_EMOJI_BY_ID.churchkhela;
  if (s.includes('ქვევრი')) return BRAND_EMOJI_BY_ID.qvevri;
  if (s.includes('სუფრა') || s.includes('ქეიფი')) return BRAND_EMOJI_BY_ID.supra;
  if (s.includes('ხინკალ')) return BRAND_EMOJI_BY_ID.khinkali;
  return null;
}

interface BrandEmojiProps {
  id: BrandEmojiDef['id'];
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
    const def = BRAND_EMOJI_BY_SHORTCODE[part];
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
