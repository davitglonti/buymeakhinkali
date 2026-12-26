export type SupraCategory = 'food' | 'drink' | 'dessert' | 'ritual';

export type SupraDishId =
  | 'mtsvadi'
  | 'khachapuri'
  | 'lobiani'
  | 'lobio'
  | 'badrijani'
  | 'pkhali'
  | 'chakhokhbili'
  | 'tabaka'
  | 'kharcho'
  | 'sulguni'
  | 'shotis-puri'
  | 'mchadi'
  | 'chacha'
  | 'tarkhuna'
  | 'borjomi'
  | 'qantsi'
  | 'churchkhela'
  | 'gozinayi'
  | 'nazuqi'
  | 'tamada';

export interface SupraLayer {
  src: string;
  outerClass: string;
  innerClass?: string;
}

export interface SupraDish {
  id: SupraDishId;
  name: string;
  category: SupraCategory;
  defaultKhinkali: number;
  aliases?: string[];
  isVip?: boolean;
  badge?: string;
  benefits?: string[];
  layers: SupraLayer[];
}

export const SUPRA_CATEGORIES: ReadonlyArray<{ id: 'all' | SupraCategory; label: string }> = [
  { id: 'all', label: 'ყველა' },
  { id: 'food', label: 'საჭმელი' },
  { id: 'drink', label: 'სასმელი' },
  { id: 'dessert', label: 'დესერტი' },
  { id: 'ritual', label: 'სუფრის რიტუალი' },
];

export const SUPRA_DISHES: SupraDish[] = [
  // Featured VIP — სუფრის რიტუალი
  {
    id: 'tamada',
    name: 'თამადის სადღეგრძელო',
    category: 'ritual',
    defaultKhinkali: 250,
    isVip: true,
    badge: '👑 VIP',
    aliases: ['თამადა', 'სადღეგრძელო', 'საფერავი', 'ღვინო', 'wine'],
    benefits: [
      '15-წამიანი ოქროსფერი VIP ალერტი კონფეტით და ფანფარით OBS-ში',
      'რიგის გადახტომა (Priority Queue) + გარანტირებული TTS ხმით წაკითხვა',
      'YouTube „ქეიფი“ მაქსიმალური 5 წუთიანი დროით',
      '👑 „სტრიმის თამადა“ ოქროსფერი ბეჯი ავტორის გვერდზე და ტოპ დონატორებში',
      'ოქროსფერი VIP Story ბარათი Instagram-ისთვის',
      'ყველა დახურული ბონუსის ავტომატური გახსნა და ცოცხალი Shoutout',
    ],
    layers: [{ src: '/assets/dishes/tamada.svg', outerClass: 'inset-0' }],
  },
  // Row 1 — საჭმელი
  {
    id: 'mtsvadi',
    name: 'მწვადი',
    category: 'food',
    defaultKhinkali: 15,
    layers: [{ src: '/assets/dishes/mtsvadi.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'khachapuri',
    name: 'იმერული ხაჭაპური',
    category: 'food',
    defaultKhinkali: 12,
    aliases: ['ხაჭაპური', 'აჭარული ხაჭაპური', 'imeruli'],
    layers: [{ src: '/assets/dishes/khachapuri.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'lobiani',
    name: 'ლობიანი',
    category: 'food',
    defaultKhinkali: 8,
    layers: [{ src: '/assets/dishes/lobiani.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'lobio',
    name: 'ლობიო ქოთანში',
    category: 'food',
    defaultKhinkali: 10,
    aliases: ['ლობიო'],
    layers: [{ src: '/assets/dishes/lobio.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'badrijani',
    name: 'ბადრიჯანი ნიგვზით',
    category: 'food',
    defaultKhinkali: 9,
    aliases: ['ბადრიჯანი'],
    layers: [{ src: '/assets/dishes/badrijani.svg', outerClass: 'inset-0' }],
  },

  // Row 2 — საჭმელი
  {
    id: 'pkhali',
    name: 'ფხალი',
    category: 'food',
    defaultKhinkali: 8,
    layers: [{ src: '/assets/dishes/pkhali.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'chakhokhbili',
    name: 'ჩახოხბილი',
    category: 'food',
    defaultKhinkali: 16,
    layers: [{ src: '/assets/dishes/chakhokhbili.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'tabaka',
    name: 'ტაბაკა',
    category: 'food',
    defaultKhinkali: 18,
    layers: [{ src: '/assets/dishes/tabaka.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'kharcho',
    name: 'ხარჩო',
    category: 'food',
    defaultKhinkali: 14,
    layers: [{ src: '/assets/dishes/kharcho.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'sulguni',
    name: 'სულგუნი',
    category: 'food',
    defaultKhinkali: 10,
    layers: [{ src: '/assets/dishes/sulguni.svg', outerClass: 'inset-0' }],
  },

  // Row 3 — საჭმელი & სასმელი
  {
    id: 'shotis-puri',
    name: 'შოთის პური',
    category: 'food',
    defaultKhinkali: 2,
    aliases: ['შოთი', 'პური'],
    layers: [{ src: '/assets/dishes/shotis-puri.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'mchadi',
    name: 'მჭადი',
    category: 'food',
    defaultKhinkali: 3,
    layers: [{ src: '/assets/dishes/mchadi.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'chacha',
    name: 'ჭაჭა',
    category: 'drink',
    defaultKhinkali: 10,
    layers: [{ src: '/assets/dishes/chacha.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'tarkhuna',
    name: 'ტარხუნა',
    category: 'drink',
    defaultKhinkali: 4,
    layers: [{ src: '/assets/dishes/tarkhuna.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'borjomi',
    name: 'ბორჯომი',
    category: 'drink',
    defaultKhinkali: 3,
    layers: [{ src: '/assets/dishes/borjomi.svg', outerClass: 'inset-0' }],
  },

  // Row 4 — სასმელი, დესერტი & სუფრის რიტუალი
  {
    id: 'qantsi',
    name: 'ყანწი',
    category: 'drink',
    defaultKhinkali: 25,
    aliases: ['kantsi'],
    layers: [{ src: '/assets/dishes/qantsi.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'churchkhela',
    name: 'ჩურჩხელა',
    category: 'dessert',
    defaultKhinkali: 4,
    layers: [{ src: '/assets/dishes/churchkhela.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'gozinayi',
    name: 'გოზინაყი',
    category: 'dessert',
    defaultKhinkali: 7,
    aliases: ['gozinaki'],
    layers: [{ src: '/assets/dishes/gozinayi.svg', outerClass: 'inset-0' }],
  },
  {
    id: 'nazuqi',
    name: 'ნაზუქი',
    category: 'dessert',
    defaultKhinkali: 5,
    aliases: ['nazuki'],
    layers: [{ src: '/assets/dishes/nazuqi.svg', outerClass: 'inset-0' }],
  },
];

export const SUPRA_BY_ID: Record<SupraDishId, SupraDish> = Object.fromEntries(
  SUPRA_DISHES.map((dish) => [dish.id, dish])
) as Record<SupraDishId, SupraDish>;

export function isTamadaVip(label?: string | null, amountGel?: number): boolean {
  const normalized = (label || '').trim().toLowerCase();
  if (normalized.includes('თამად') || normalized.includes('tamada')) {
    return true;
  }
  return Boolean(amountGel && amountGel >= 250);
}

export function findSupraDish(label?: string | null): SupraDish | undefined {
  if (!label) return undefined;
  const normalized = label.trim().toLowerCase().replace(/^\d+\s*[×x]\s*/i, '');
  if (!normalized || normalized === 'ხინკალი' || normalized === 'khinkali') {
    return undefined;
  }

  return (
    SUPRA_DISHES.find(
      (dish) => normalized === dish.id || normalized === dish.name.toLowerCase()
    ) ??
    SUPRA_DISHES.find(
      (dish) =>
        normalized.includes(dish.name.toLowerCase()) ||
        dish.aliases?.some(
          (alias) =>
            normalized === alias.toLowerCase() || normalized.includes(alias.toLowerCase())
        )
    )
  );
}
