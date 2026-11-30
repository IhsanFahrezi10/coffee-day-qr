import { MenuItem } from '@/types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getKindBadge(menu: MenuItem): {
  tag: string;
  accent: string;
  bg: string;
  symbol: string;
} {
  const name = menu.name.toLowerCase();
  const desc = (menu.description || '').toLowerCase();
  const text = `${name} ${desc}`;

  if (menu.category === 'Minuman') {
    if (
      name.includes('coffee') ||
      name.includes('kopi') ||
      name.includes('espresso') ||
      name.includes('dopio') ||
      name.includes('sanger') ||
      name.includes('americano') ||
      name.includes('long black') ||
      name.includes('cappucino') ||
      name.includes('mochacino') ||
      name.includes('vietnam drip') ||
      name.includes('machiato') ||
      name.includes('afogato')
    ) {
      return { tag: 'COFFEE', accent: '#8A784E', bg: '#E7EFC7', symbol: '☕' };
    }
    if (text.includes('jus') || name.includes('juice')) {
      return { tag: 'FRESH JUICE', accent: '#5A7836', bg: '#E7EFC7', symbol: '🍊' };
    }
    if (text.includes('herbal') || text.includes('jahe') || text.includes('kunyit') || text.includes('temulawak')) {
      return { tag: 'HERBAL', accent: '#75663E', bg: '#E7EFC7', symbol: '🌿' };
    }
    return { tag: 'DRINK', accent: '#6B7D47', bg: '#E7EFC7', symbol: '🥤' };
  }

  if (name.startsWith('nasi ') || name.startsWith('nasgor') || text.includes('nasi goreng')) {
    return { tag: 'RICE DISH', accent: '#8A784E', bg: '#E7EFC7', symbol: '🍛' };
  }
  if (name.includes('burger')) {
    return { tag: 'BURGER', accent: '#8A784E', bg: '#E7EFC7', symbol: '🍔' };
  }
  if (name.includes('steak')) {
    return { tag: 'STEAK', accent: '#75663E', bg: '#E7EFC7', symbol: '🥩' };
  }
  if (
    name.includes('indomie') ||
    name.includes('noodle') ||
    name.includes('spaghetti') ||
    name.includes('kwetiau') ||
    name.includes('ifumie') ||
    name.includes('mie ')
  ) {
    return { tag: 'NOODLE & PASTA', accent: '#8A784E', bg: '#E7EFC7', symbol: '🍜' };
  }
  if (menu.category === 'Snack') {
    return { tag: 'SNACK', accent: '#6B7D47', bg: '#E7EFC7', symbol: '🍟' };
  }
  return { tag: 'SPECIAL DISH', accent: '#8A784E', bg: '#E7EFC7', symbol: '🍽️' };
}

export function getMenuDisplayImage(menu: MenuItem): string {
  if (menu.image_url && menu.image_url.trim().length > 0) {
    return menu.image_url.trim();
  }

  const info = getKindBadge(menu);
  const shortTitle =
    menu.name.length > 20 ? `${menu.name.slice(0, 19)}…` : menu.name;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F6F9EC" />
          <stop offset="100%" stop-color="#E7EFC7" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" rx="36" fill="url(#bgGrad)" />
      <circle cx="200" cy="158" r="74" fill="#3B3B1A" opacity="0.08" />
      <circle cx="200" cy="158" r="54" fill="#3B3B1A" />
      <text x="200" y="175" text-anchor="middle" font-size="44">${info.symbol}</text>
      <rect x="122" y="236" width="156" height="24" rx="12" fill="${info.accent}" opacity="0.18" />
      <text x="200" y="252" text-anchor="middle" fill="#3B3B1A" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800" letter-spacing="1.4">${escapeXml(info.tag)}</text>
      <text x="200" y="292" text-anchor="middle" fill="#3B3B1A" font-family="system-ui, -apple-system, sans-serif" font-size="19" font-weight="800">${escapeXml(shortTitle)}</text>
      <text x="200" y="318" text-anchor="middle" fill="#8A784E" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600">COFFEE DAY</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getHeroSlideImage(
  title: string,
  badge: string,
  emoji: string,
  customUrl?: string
): string {
  if (customUrl && customUrl.trim().length > 0) {
    return customUrl.trim();
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="420" viewBox="0 0 900 420">
      <defs>
        <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3B3B1A" />
          <stop offset="65%" stop-color="#4F4F25" />
          <stop offset="100%" stop-color="#8A784E" />
        </linearGradient>
      </defs>
      <rect width="900" height="420" fill="url(#heroBg)" />
      <circle cx="730" cy="210" r="145" fill="#E7EFC7" opacity="0.12" />
      <circle cx="730" cy="210" r="105" fill="#E7EFC7" opacity="0.16" />
      <text x="730" y="236" text-anchor="middle" font-size="88">${emoji}</text>
      <text x="48" y="392" fill="#E7EFC7" opacity="0.35" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="2">${escapeXml(badge)} • COFFEE DAY</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}