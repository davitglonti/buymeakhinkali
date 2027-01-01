export interface GifPreset {
  id: string;
  key: string; // saved as `preset:<id>`
  label: string;
  emoji: string;
  webp: string;
  png512: string;
  bgClass: string;
  animClass: string;
  /** Any active club member on that creator (მეგობარი / ფანი / VIP) */
  clubOnly?: boolean;
  /** Strictly PRO / VIP (gold tier) member on that creator */
  proOnly?: boolean;
}

export const GIF_PRESETS: GifPreset[] = [
  {
    id: 'khinkali',
    key: 'preset:khinkali',
    label: 'ხინკალი',
    emoji: '🥟',
    webp: '/emojis/webp-128/khinkali.webp',
    png512: '/emojis/png-512/khinkali.png',
    bgClass: 'from-[#fff6e9] to-[#fbe9cf]',
    animClass: 'animate-bounce',
  },
  {
    id: 'khinkali_love',
    key: 'preset:khinkali_love',
    label: 'სიყვარული',
    emoji: '❤️',
    webp: '/emojis/webp-128/khinkali_love.webp',
    png512: '/emojis/png-512/khinkali_love.png',
    bgClass: 'from-[#ffe9ec] to-[#ffd2d9]',
    animClass: 'animate-pulse',
  },
  {
    id: 'gaumarjos',
    key: 'preset:gaumarjos',
    label: 'გაუმარჯოს!',
    emoji: '🥂',
    webp: '/emojis/webp-128/gaumarjos.webp',
    png512: '/emojis/png-512/gaumarjos.png',
    bgClass: 'from-[#fff9e6] to-[#ffe6a3]',
    animClass: 'animate-bounce',
  },
  {
    id: 'acharuli',
    key: 'preset:acharuli',
    label: 'აჭარული',
    emoji: '🧀',
    webp: '/emojis/webp-128/acharuli.webp',
    png512: '/emojis/png-512/acharuli.png',
    bgClass: 'from-[#fff4df] to-[#ffe0a8]',
    animClass: 'animate-pulse',
  },
  {
    id: 'mtsvadi',
    key: 'preset:mtsvadi',
    label: 'მწვადი',
    emoji: '🍢',
    webp: '/emojis/webp-128/mtsvadi.webp',
    png512: '/emojis/png-512/mtsvadi.png',
    bgClass: 'from-[#ffece2] to-[#ffccb3]',
    animClass: 'animate-bounce',
  },
  {
    id: 'kantsi',
    key: 'preset:kantsi',
    label: 'ყანწი',
    emoji: '📯',
    webp: '/emojis/webp-128/kantsi.webp',
    png512: '/emojis/png-512/kantsi.png',
    bgClass: 'from-[#f8efe3] to-[#ebd4b7]',
    animClass: 'animate-bounce',
  },
  {
    id: 'churchkhela',
    key: 'preset:churchkhela',
    label: 'ჩურჩხელა',
    emoji: '🍇',
    webp: '/emojis/webp-128/churchkhela.webp',
    png512: '/emojis/png-512/churchkhela.png',
    bgClass: 'from-[#f8e8ee] to-[#eac8d6]',
    animClass: 'animate-pulse',
  },
  {
    id: 'qvevri',
    key: 'preset:qvevri',
    label: 'ქვევრი',
    emoji: '🏺',
    webp: '/emojis/webp-128/qvevri.webp',
    png512: '/emojis/png-512/qvevri.png',
    bgClass: 'from-[#f9ede0] to-[#e9cfb2]',
    animClass: 'animate-pulse',
  },
  // Exclusive Khinkali Club stickers (locked for non-members on that creator)
  {
    id: 'supra',
    key: 'preset:supra',
    label: 'სუფრა',
    emoji: '🎉',
    webp: '/emojis/webp-128/supra.webp',
    png512: '/emojis/png-512/supra.png',
    bgClass: 'from-[#fff1d9] to-[#f7cb88]',
    animClass: 'animate-pulse',
    clubOnly: true,
  },
  {
    id: 'khinkali_cool',
    key: 'preset:khinkali_cool',
    label: 'მაგარია',
    emoji: '😎',
    webp: '/emojis/webp-128/khinkali_cool.webp',
    png512: '/emojis/png-512/khinkali_cool.png',
    bgClass: 'from-[#e5f3ff] to-[#b5dcff]',
    animClass: 'animate-pulse',
    clubOnly: true,
  },
  // Exclusive PRO / VIP animated GIFs (locked for everyone except gold VIP subscribers on that creator)
  {
    id: 'tamada',
    key: 'preset:tamada',
    label: 'თამადა',
    emoji: '👑',
    webp: '/emojis/webp-128/tamada.webp',
    png512: '/emojis/png-512/tamada.png',
    bgClass: 'from-[#fff8dc] to-[#f4c44e]',
    animClass: 'bmak-gif-rock',
    clubOnly: true,
    proOnly: true,
  },
  {
    id: 'khinkali_fire',
    key: 'preset:khinkali_fire',
    label: 'ცეცხლი',
    emoji: '🔥',
    webp: '/emojis/webp-128/khinkali_fire.webp',
    png512: '/emojis/png-512/khinkali_fire.png',
    bgClass: 'from-[#ffe4d6] to-[#ff9f70]',
    animClass: 'bmak-gif-fire',
    clubOnly: true,
    proOnly: true,
  },
  {
    id: 'pro_golden_khinkali',
    key: 'preset:pro_golden_khinkali',
    label: 'ოქროს ხინკალი',
    emoji: '✨',
    webp: '/emojis/webp-128/khinkali_fire.webp',
    png512: '/emojis/png-512/khinkali_fire.png',
    bgClass: 'from-[#fff6c7] via-[#ffd766] to-[#f2a93b]',
    animClass: 'bmak-gif-gold',
    clubOnly: true,
    proOnly: true,
  },
  {
    id: 'pro_vip_party',
    key: 'preset:pro_vip_party',
    label: 'VIP ქეიფი',
    emoji: '🎆',
    webp: '/emojis/webp-128/supra.webp',
    png512: '/emojis/png-512/supra.png',
    bgClass: 'from-[#ffe1d6] via-[#ffd166] to-[#d8b4fe]',
    animClass: 'bmak-gif-party',
    clubOnly: true,
    proOnly: true,
  },
  {
    id: 'pro_tamada_toast',
    key: 'preset:pro_tamada_toast',
    label: 'თამადის ტოსტი',
    emoji: '🥂',
    webp: '/emojis/webp-128/gaumarjos.webp',
    png512: '/emojis/png-512/gaumarjos.png',
    bgClass: 'from-[#fff5d6] via-[#ffe299] to-[#f7c873]',
    animClass: 'bmak-gif-rock',
    clubOnly: true,
    proOnly: true,
  },
  {
    id: 'pro_king_kantsi',
    key: 'preset:pro_king_kantsi',
    label: 'მეფის ყანწი',
    emoji: '🏆',
    webp: '/emojis/webp-128/kantsi.webp',
    png512: '/emojis/png-512/kantsi.png',
    bgClass: 'from-[#2b1b14] via-[#5c361d] to-[#b57909]',
    animClass: 'bmak-gif-gold',
    clubOnly: true,
    proOnly: true,
  },
];

// Keep legacy preset keys working seamlessly for older donations & tests
const LEGACY_CLUB_ONLY_KEYS = [
  'preset:club_gold',
  'preset:club_diamond',
  'preset:club_khinkali',
  'preset:club_sparkles',
];

const LEGACY_PRO_ONLY_KEYS = ['preset:club_gold', 'preset:club_khinkali'];

const LEGACY_ALIAS_MAP: Record<string, string> = {
  party: 'supra',
  fire: 'khinkali_fire',
  heart: 'khinkali_love',
  clap: 'gaumarjos',
  toast: 'gaumarjos',
  star: 'khinkali_cool',
  crown: 'tamada',
  rocket: 'khinkali_fire',
  club_gold: 'tamada',
  club_diamond: 'khinkali_cool',
  club_khinkali: 'khinkali_fire',
  club_sparkles: 'supra',
};

export const CLUB_ONLY_GIF_KEYS = new Set([
  ...GIF_PRESETS.filter((g) => g.clubOnly || g.proOnly).map((g) => g.key),
  ...LEGACY_CLUB_ONLY_KEYS,
]);

export const PRO_ONLY_GIF_KEYS = new Set([
  ...GIF_PRESETS.filter((g) => g.proOnly).map((g) => g.key),
  ...LEGACY_PRO_ONLY_KEYS,
]);

export function isClubOnlyGif(gifUrl?: string): boolean {
  if (!gifUrl) return false;
  return CLUB_ONLY_GIF_KEYS.has(gifUrl.trim().toLowerCase());
}

export function isProOnlyGif(gifUrl?: string): boolean {
  if (!gifUrl) return false;
  return PRO_ONLY_GIF_KEYS.has(gifUrl.trim().toLowerCase());
}

export function findGifPreset(gifUrl?: string): GifPreset | undefined {
  if (!gifUrl || !gifUrl.startsWith('preset:')) return undefined;
  const rawId = gifUrl.slice('preset:'.length).trim().toLowerCase();
  const id = LEGACY_ALIAS_MAP[rawId] ?? rawId;
  return GIF_PRESETS.find((g) => g.id === id);
}

export function isExternalGifUrl(gifUrl?: string): boolean {
  return Boolean(gifUrl && /^https?:\/\//i.test(gifUrl));
}
