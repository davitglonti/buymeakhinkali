export type SupraDishId =
  | 'khinkali'
  | 'khachapuri'
  | 'mtsvadi'
  | 'lobiani'
  | 'churchkhela'
  | 'wine';

export interface SupraLayer {
  src: string;
  outerClass: string;
  innerClass?: string;
}

export interface SupraDish {
  id: SupraDishId;
  name: string;
  defaultKhinkali: number;
  layers: SupraLayer[];
}

export const SUPRA_DISHES: SupraDish[] = [
  {
    id: 'khinkali',
    name: 'ხინკალი',
    defaultKhinkali: 5,
    layers: [
      {
        src: '/assets/khinkali-hero-150.svg',
        outerClass: 'inset-[8%]',
      },
    ],
  },
  {
    id: 'khachapuri',
    name: 'აჭარული ხაჭაპური',
    defaultKhinkali: 12,
    layers: [
      {
        src: '/assets/dishes/khachapuri.svg',
        outerClass: 'inset-[4%]',
      },
    ],
  },
  {
    id: 'mtsvadi',
    name: 'მწვადი',
    defaultKhinkali: 15,
    layers: [
      {
        src: '/assets/dishes/mtsvadi.svg',
        outerClass: 'inset-[4%]',
      },
    ],
  },
  {
    id: 'lobiani',
    name: 'ლობიანი',
    defaultKhinkali: 8,
    layers: [
      {
        src: '/assets/dishes/lobiani.svg',
        outerClass: 'inset-[4%]',
      },
    ],
  },
  {
    id: 'churchkhela',
    name: 'ჩურჩხელა',
    defaultKhinkali: 4,
    layers: [
      {
        src: '/assets/dishes/churchkhela.svg',
        outerClass: 'inset-[4%]',
      },
    ],
  },
  {
    id: 'wine',
    name: 'საფერავი',
    defaultKhinkali: 20,
    layers: [
      {
        src: '/assets/dishes/wine.svg',
        outerClass: 'inset-[4%]',
      },
    ],
  },
];

export const SUPRA_BY_ID: Record<SupraDishId, SupraDish> = Object.fromEntries(
  SUPRA_DISHES.map((dish) => [dish.id, dish])
) as Record<SupraDishId, SupraDish>;

export function findSupraDish(label?: string | null): SupraDish | undefined {
  if (!label) return undefined;
  const normalized = label.trim().toLowerCase();
  return SUPRA_DISHES.find(
    (dish) =>
      normalized === dish.id ||
      normalized === dish.name.toLowerCase() ||
      normalized.includes(dish.name.toLowerCase())
  );
}
