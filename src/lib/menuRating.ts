import { MenuItem } from '@/types';

const BEST_SELLER_KEYWORDS = [
  'sanger arabica',
  'brown sugar',
  'teh tarik',
  'avocado float',
  'thai iced coffee',
  'ayam woku',
  'ikan sedap wangi',
  'ayam sedap wangi',
  'brokoli tofu',
  'burger ayam',
  'cheese chicken burger',
  'pisang kriuk',
  'roti bakar',
  'bakwan pecal',
  'omelet',
  'nasi ayam saus tomyam',
  'nasi ayam kremes',
  'nasi ayam cabe ijo',
  'nasi ayam cabe rica',
  'nasi ikan asam manis',
  'indomie kuno',
  'indomie full spek',
  'noodle telur',
  'spaghetti aglio',
  'gurame',
];

export function getMenuRatingInfo(menu: MenuItem): {
  rating: string;
  isTopDish: boolean;
  orderCountLabel: string;
} {
  const lowerName = menu.name.toLowerCase();
  const lowerDesc = (menu.description || '').toLowerCase();
  const combined = `${lowerName} ${lowerDesc}`;

  const matchedBestSeller = BEST_SELLER_KEYWORDS.some((kw) => combined.includes(kw));

  let hash = 0;
  for (let i = 0; i < menu.name.length; i++) {
    hash = (hash * 31 + menu.name.charCodeAt(i)) % 1000;
  }

  if (matchedBestSeller) {
    const score = (4.8 + (hash % 3) * 0.1).toFixed(1);
    const orders = 65 + (hash % 85);
    return {
      rating: score,
      isTopDish: true,
      orderCountLabel: `${orders}+ terjual`,
    };
  }

  const score = (4.5 + (hash % 4) * 0.1).toFixed(1);
  const orders = 20 + (hash % 45);
  return {
    rating: score,
    isTopDish: false,
    orderCountLabel: `${orders}+ terjual`,
  };
}