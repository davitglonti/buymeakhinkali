export type BrandEmojiId =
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

export interface BrandEmojiDef {
  id: BrandEmojiId;
  shortcode: string;
  label: string;
  category: 'food' | 'drink' | 'reaction' | 'culture';
  webp: string;
  png128: string;
  png512: string;
  /** Requires any active club membership (მეგობარი / ფანი / VIP) on that creator */
  clubOnly?: boolean;
  /** Requires active PRO/VIP (gold) membership on that creator */
  proOnly?: boolean;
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
  // Club-only emojis (any active member on that creator)
  {
    id: 'supra',
    shortcode: ':supra:',
    label: 'ქართული სუფრა',
    category: 'culture',
    webp: '/emojis/webp-128/supra.webp',
    png128: '/emojis/png-128/supra.png',
    png512: '/emojis/png-512/supra.png',
    clubOnly: true,
  },
  {
    id: 'khinkali_cool',
    shortcode: ':khinkali_cool:',
    label: 'მაგარი ხინკალი',
    category: 'reaction',
    webp: '/emojis/webp-128/khinkali_cool.webp',
    png128: '/emojis/png-128/khinkali_cool.png',
    png512: '/emojis/png-512/khinkali_cool.png',
    clubOnly: true,
  },
  // PRO / VIP-only emojis (gold tier on that creator)
  {
    id: 'tamada',
    shortcode: ':tamada:',
    label: 'თამადა',
    category: 'culture',
    webp: '/emojis/webp-128/tamada.webp',
    png128: '/emojis/png-128/tamada.png',
    png512: '/emojis/png-512/tamada.png',
    proOnly: true,
  },
  {
    id: 'khinkali_fire',
    shortcode: ':khinkali_fire:',
    label: 'ცეცხლოვანი ხინკალი',
    category: 'reaction',
    webp: '/emojis/webp-128/khinkali_fire.webp',
    png128: '/emojis/png-128/khinkali_fire.png',
    png512: '/emojis/png-512/khinkali_fire.png',
    proOnly: true,
  },
];

export const BRAND_EMOJI_BY_ID = Object.fromEntries(
  BRAND_EMOJIS.map((e) => [e.id, e])
) as Record<BrandEmojiId, BrandEmojiDef>;

export const BRAND_EMOJI_BY_SHORTCODE = Object.fromEntries(
  BRAND_EMOJIS.map((e) => [e.shortcode, e])
) as Record<string, BrandEmojiDef>;

export function extractShortcodes(text?: string | null): string[] {
  if (!text) return [];
  const matches = text.match(/:[a-z0-9_]+:/gi);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.toLowerCase())));
}

/**
 * Checks whether a donation message uses restricted `:shortcode:` emojis
 * for the given membership tier on THAT specific creator.
 */
export function checkMessageEmojiAccess(
  text: string | null | undefined,
  clubLevel: 'bronze' | 'silver' | 'gold' | null
): { ok: true } | { ok: false; tierRequired: 'club' | 'pro'; shortcode: string; error: string } {
  const tokens = extractShortcodes(text);
  for (const token of tokens) {
    const def = BRAND_EMOJI_BY_SHORTCODE[token];
    if (!def) continue;
    if (def.proOnly && clubLevel !== 'gold') {
      return {
        ok: false,
        tierRequired: 'pro',
        shortcode: def.shortcode,
        error: `სტიკერი „${def.label}“ (${def.shortcode}) ხელმისაწვდომია მხოლოდ ამ ავტორის PRO/VIP გამომწერებისთვის`,
      };
    }
    if (def.clubOnly && !clubLevel) {
      return {
        ok: false,
        tierRequired: 'club',
        shortcode: def.shortcode,
        error: `სტიკერი „${def.label}“ (${def.shortcode}) ხელმისაწვდომია მხოლოდ ამ ავტორის ხინკლის კლუბის წევრებისთვის`,
      };
    }
  }
  return { ok: true };
}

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
