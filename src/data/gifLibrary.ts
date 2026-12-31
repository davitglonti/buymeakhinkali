export interface GifPreset {
  id: string;
  key: string; // saved as `preset:<id>`
  label: string;
  emoji: string;
  bgClass: string;
  animClass: string;
  clubOnly?: boolean;
}

export const GIF_PRESETS: GifPreset[] = [
  {
    id: 'party',
    key: 'preset:party',
    label: 'ქეიფი',
    emoji: '🥳',
    bgClass: 'from-[#fff2d6] to-[#ffd27d]',
    animClass: 'animate-bounce',
  },
  {
    id: 'fire',
    key: 'preset:fire',
    label: 'ცეცხლი',
    emoji: '🔥',
    bgClass: 'from-[#ffe4d6] to-[#ffb28a]',
    animClass: 'animate-pulse',
  },
  {
    id: 'heart',
    key: 'preset:heart',
    label: 'სიყვარული',
    emoji: '❤️',
    bgClass: 'from-[#ffe3e8] to-[#ffadc0]',
    animClass: 'animate-pulse',
  },
  {
    id: 'clap',
    key: 'preset:clap',
    label: 'ოვაციები',
    emoji: '👏',
    bgClass: 'from-[#e3f2e7] to-[#b8e2c4]',
    animClass: 'animate-bounce',
  },
  {
    id: 'toast',
    key: 'preset:toast',
    label: 'გაგიმარჯოს!',
    emoji: '🥂',
    bgClass: 'from-[#fff9e6] to-[#ffe6a3]',
    animClass: 'animate-bounce',
  },
  {
    id: 'star',
    key: 'preset:star',
    label: 'ვარსკვლავი',
    emoji: '🤩',
    bgClass: 'from-[#efe7ff] to-[#d6c2ff]',
    animClass: 'animate-pulse',
  },
  {
    id: 'crown',
    key: 'preset:crown',
    label: 'ლეგენდა',
    emoji: '👑',
    bgClass: 'from-[#fff4cc] to-[#ffd166]',
    animClass: 'animate-bounce',
  },
  {
    id: 'rocket',
    key: 'preset:rocket',
    label: 'ტოპზე!',
    emoji: '🚀',
    bgClass: 'from-[#e0f2fe] to-[#bae6fd]',
    animClass: 'animate-bounce',
  },
  // Exclusive Khinkali Club stickers (locked for non-members)
  {
    id: 'club_gold',
    key: 'preset:club_gold',
    label: 'ოქროს თასი',
    emoji: '🏆',
    bgClass: 'from-[#fff8dc] to-[#f4c44e]',
    animClass: 'animate-bounce',
    clubOnly: true,
  },
  {
    id: 'club_diamond',
    key: 'preset:club_diamond',
    label: 'ბრილიანტი',
    emoji: '💎',
    bgClass: 'from-[#e0f7ff] to-[#93d5ff]',
    animClass: 'animate-pulse',
    clubOnly: true,
  },
  {
    id: 'club_khinkali',
    key: 'preset:club_khinkali',
    label: 'VIP ხინკალი',
    emoji: '🥟',
    bgClass: 'from-[#fff0e0] to-[#f2a93b]',
    animClass: 'animate-bounce',
    clubOnly: true,
  },
  {
    id: 'club_sparkles',
    key: 'preset:club_sparkles',
    label: 'სუფრის ჯადო',
    emoji: '🎆',
    bgClass: 'from-[#f3e8ff] to-[#d8b4fe]',
    animClass: 'animate-pulse',
    clubOnly: true,
  },
];

export const CLUB_ONLY_GIF_KEYS = new Set(
  GIF_PRESETS.filter((g) => g.clubOnly).map((g) => g.key)
);

export function isClubOnlyGif(gifUrl?: string): boolean {
  if (!gifUrl) return false;
  return CLUB_ONLY_GIF_KEYS.has(gifUrl.trim().toLowerCase());
}

export function findGifPreset(gifUrl?: string): GifPreset | undefined {
  if (!gifUrl || !gifUrl.startsWith('preset:')) return undefined;
  const id = gifUrl.slice('preset:'.length).trim().toLowerCase();
  return GIF_PRESETS.find((g) => g.id === id);
}

export function isExternalGifUrl(gifUrl?: string): boolean {
  return Boolean(gifUrl && /^https?:\/\//i.test(gifUrl));
}
