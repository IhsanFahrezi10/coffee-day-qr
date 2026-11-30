'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from 'framer-motion';
import {
  Search,
  Flame,
  Utensils,
  CupSoda,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import MenuCard from '@/components/menu/MenuCard';
import CartDrawer from '@/components/menu/CartDrawer';
import BrandLogo from '@/components/ui/BrandLogo';

const HERO_SLIDES = [
  {
    id: 'motto',
    badge: 'COFFEE DAY',
    title: 'Freshly brewed, served straight to your table.',
    desc: 'Biji kopi pilihan diseduh hangat untuk menemani obrolanmu.',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'signature',
    badge: 'SIGNATURE',
    title: 'Wagyu Smash Burger & Crispy Fries',
    desc: 'Menu favorit dapur Coffee Day dengan saus smoky racikan sendiri.',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'promo',
    badge: 'DISKON 20%',
    title: 'Caramel Oat Macchiato Dingin',
    desc: 'Potongan spesial hari ini untuk semua pemesanan dari meja.',
    image:
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'new',
    badge: 'MENU BARU',
    title: 'Uji Matcha Cream Latte',
    desc: 'Matcha ceremonial Jepang dipadu susu segar dan foam lembut.',
    image:
      'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=900&q=80',
  },
];

const CATEGORIES = [
  { name: 'Semua', icon: Flame },
  { name: 'Makanan', icon: Utensils },
  { name: 'Minuman', icon: CupSoda },
];

const DRINK_SUBCATEGORIES = [
  'Coffee',
  'Tea & Special',
  'Juice',
  'Herbal',
  'Cincau & Jelly',
  'Float',
] as const;

const FOOD_SUBCATEGORIES = [
  'Nasi Kombinasi',
  'Special & Gurame',
  'Burger',
  'Steak',
  'Mie & Pasta',
  'Nasi Goreng',
  'Snack',
] as const;

function getFoodSubcategory(menu: MenuItem): (typeof FOOD_SUBCATEGORIES)[number] {
  const n = menu.name.toLowerCase();
  const d = (menu.description || '').toLowerCase();
  const text = `${n} ${d}`;

  if (n.startsWith('nasi ')) return 'Nasi Kombinasi';
  if (n.startsWith('nasgor') || text.includes('nasi goreng')) return 'Nasi Goreng';
  if (n.includes('burger')) return 'Burger';
  if (n.includes('steak')) return 'Steak';
  if (
    n.includes('indomie') ||
    n.includes('noodle') ||
    n.includes('spaghetti') ||
    n.includes('kwetiau') ||
    n.includes('ifumie') ||
    n.includes('mie ')
  ) {
    return 'Mie & Pasta';
  }
  if (
    menu.category === 'Snack' ||
    n.includes('pisang kriuk') ||
    n.includes('roti bakar') ||
    n.includes('sandwich') ||
    n.includes('tahu sumedang') ||
    n.includes('tahu balik') ||
    n.includes('tempe goreng') ||
    n.includes('gado gado') ||
    n.includes('martabak mini') ||
    n.includes('nugget') ||
    n.includes('bakwan') ||
    n.includes('omelet') ||
    n.includes('risol') ||
    n.includes('lumpia') ||
    n.includes('jamur goreng') ||
    n.includes('french fries') ||
    n.includes('ubi goreng') ||
    n.includes('boiled eggs') ||
    n.includes('seasoning')
  ) {
    return 'Snack';
  }
  return 'Special & Gurame';
}

function getDrinkSubcategory(menu: MenuItem): (typeof DRINK_SUBCATEGORIES)[number] {
  const n = menu.name.toLowerCase();
  const d = (menu.description || '').toLowerCase();
  const text = `${n} ${d}`;

  if (n.includes('float') || n === '1 float' || n === '3 float') {
    return 'Float';
  }
  if (n.includes('cincau') || n.includes('jelly')) {
    return 'Cincau & Jelly';
  }
  if (
    text.includes('kunyit') ||
    text.includes('temulawak') ||
    text.includes('serai') ||
    text.includes('jahe') ||
    n.includes('o''spice') ||
    n.includes('ginger')
  ) {
    return 'Herbal';
  }
  if (text.includes('jus') || n.includes('juice')) {
    return 'Juice';
  }
  if (
    n.includes('coffee') ||
    n.includes('espresso') ||
    n.includes('dopio') ||
    n.includes('sanger') ||
    n.includes('americano') ||
    n.includes('long black') ||
    n.includes('cappucino') ||
    n.includes('mochacino') ||
    n.includes('kopi') ||
    n.includes('vietnam drip') ||
    n.includes('machiato') ||
    n.includes('afogato')
  ) {
    return 'Coffee';
  }
  return 'Tea & Special';
}

function CafeTableIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 9h16" />
      <path d="M12 9v10" />
      <path d="M8 19h8" />
      <path d="M5 13v6" />
      <path d="M19 13v6" />
    </svg>
  );
}

function MenuPageContent() {
  const searchParams = useSearchParams();
  const { tableNumber, setTableNumber } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isDocked, setIsDocked] = useState(false);

  const { scrollY } = useScroll();
  const heroScale = useTransform(scrollY, [0, 175], [1, 0.84]);
  const heroOpacity = useTransform(scrollY, [0, 145], [1, 0]);
  const heroY = useTransform(scrollY, [0, 175], [0, -14]);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setIsDocked(latest > 165);
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const mejaParam = searchParams.get('meja') || searchParams.get('table');
    if (mejaParam) {
      setTableNumber(mejaParam.padStart(2, '0'));
    }
  }, [searchParams, setTableNumber]);

  useEffect(() => {
    async function fetchMenus() {
      const { data, error } = await supabase
        .from('menus')
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMenus(data);
      }
      setLoading(false);
    }
    fetchMenus();
  }, []);

  const handleSelectMainCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setSelectedSubcategory('Semua');
  };

  const activeSubcategories: readonly string[] =
    selectedCategory === 'Minuman'
      ? DRINK_SUBCATEGORIES
      : selectedCategory === 'Makanan'
      ? FOOD_SUBCATEGORIES
      : [];

  const displayTable = mounted ? tableNumber : '01';
  const currentSlide = HERO_SLIDES[slideIndex];

  const filteredMenus = menus.filter((menu) => {
    const isDrink = menu.category === 'Minuman';
    const isFood =
      menu.category === 'Makanan' ||
      menu.category === 'Snack' ||
      (!isDrink && menu.category !== 'Minuman');

    const matchCategory =
      selectedCategory === 'Semua' ||
      (selectedCategory === 'Minuman' && isDrink) ||
      (selectedCategory === 'Makanan' && isFood);

    let matchSubcategory = true;
    if (selectedSubcategory !== 'Semua') {
      if (selectedCategory === 'Minuman') {
        matchSubcategory = getDrinkSubcategory(menu) === selectedSubcategory;
      } else if (selectedCategory === 'Makanan') {
        matchSubcategory = getFoodSubcategory(menu) === selectedSubcategory;
      }
    }

    const matchSearch =
      menu.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (menu.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchCategory && matchSubcategory && matchSearch;
  });

  return (
    <main className="min-h-[100dvh] bg-[#F6F9EC] flex flex-col">
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
          isDocked
            ? 'bg-[#F6F9EC]/92 backdrop-blur-xl'
            : 'bg-[#F6F9EC]/85 backdrop-blur-md'
        }`}
      >
        <div className="max-w-lg mx-auto h-[60px] px-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2.5"
          >
            <BrandLogo className="w-9 h-9 object-contain" />
            <h1 className="font-extrabold text-[#3B3B1A] text-lg tracking-tight">
              Coffee Day<span className="text-[#8A784E]">.</span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            title={`Nomor Meja ${displayTable}`}
            aria-label={`Nomor Meja ${displayTable}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3.5 py-1.5 rounded-full"
          >
            <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums tracking-tight">
              {displayTable}
            </span>
          </motion.div>
        </div>
      </header>

      <div className="max-w-lg w-full mx-auto px-4 pt-1 pb-2 overflow-hidden">
        <motion.section
          style={{
            scale: heroScale,
            opacity: heroOpacity,
            y: heroY,
            transformOrigin: 'top center',
          }}
          className="relative h-44 sm:h-48 rounded-[26px] overflow-hidden bg-[#3B3B1A] shadow-md shadow-[#3B3B1A]/15 will-change-transform"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={`bg-${currentSlide.id}`}
              src={currentSlide.image}
              alt={currentSlide.title}
              initial={{ opacity: 0, scale: 1.07 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-r from-[#3B3B1A]/95 via-[#3B3B1A]/75 to-[#3B3B1A]/15" />

          <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="max-w-[76%]"
              >
                <span className="inline-block bg-[#E7EFC7]/20 backdrop-blur-xs text-[#E7EFC7] text-[10px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
                  {currentSlide.badge}
                </span>
                <h2 className="font-extrabold text-base sm:text-lg text-white tracking-tight leading-snug line-clamp-2">
                  {currentSlide.title}
                </h2>
                <p className="text-xs text-[#E7EFC7]/90 line-clamp-2 mt-1 leading-relaxed">
                  {currentSlide.desc}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === slideIndex
                      ? 'w-5 bg-[#E7EFC7]'
                      : 'w-1.5 bg-[#E7EFC7]/40 hover:bg-[#E7EFC7]/70'
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.section>
      </div>

      <div
        className={`sticky top-[60px] z-30 w-full transition-all duration-200 ${
          isDocked
            ? 'bg-[#F6F9EC]/92 backdrop-blur-xl shadow-[0_12px_24px_-12px_rgba(59,59,26,0.22)]'
            : 'bg-[#F6F9EC]'
        }`}
      >
        <div className="max-w-lg mx-auto px-4 pt-2 pb-3.5 space-y-3">
          {/* Search Bar */}
          <div className="relative rounded-2xl p-[2px] overflow-hidden bg-[#AEC8A4]/35 shadow-2xs">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-200%] animate-dual-stroke"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg 55deg, #8A784E 75deg, #3B3B1A 115deg, transparent 135deg 235deg, #8A784E 255deg, #3B3B1A 295deg, transparent 315deg 360deg)',
              }}
            />
            <div className="relative bg-white rounded-[14px] flex items-center">
              <Search className="w-4 h-4 text-[#8A784E] ml-3.5 shrink-0" strokeWidth={1.9} />
              <input
                type="text"
                placeholder="Cari kopi, nasi, snack, atau olahan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-2.5 pr-4 py-3 bg-transparent text-xs sm:text-sm text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Kategori Utama Lingkaran */}
          <div className="flex items-center justify-center gap-7">
            {CATEGORIES.map(({ name, icon: Icon }) => {
              const active = selectedCategory === name;
              return (
                <motion.button
                  key={name}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.91 }}
                  onClick={() => handleSelectMainCategory(name)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <div
                    className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-colors ${
                      active
                        ? 'text-[#E7EFC7] shadow-md shadow-[#3B3B1A]/20'
                        : 'bg-white text-[#3B3B1A] group-hover:bg-[#E7EFC7]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeCircleCategory"
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className="absolute inset-0 bg-[#3B3B1A] rounded-full"
                      />
                    )}
                    <Icon className="w-5 h-5 relative z-10" strokeWidth={1.85} />
                  </div>
                  <span
                    className={`text-[11px] tracking-tight transition-colors ${
                      active
                        ? 'font-extrabold text-[#3B3B1A]'
                        : 'font-semibold text-[#8A784E]'
                    }`}
                  >
                    {name}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Sub-Kategori Jenis Olahan (Muncul saat Makanan / Minuman dipilih) */}
          <AnimatePresence initial={false}>
            {activeSubcategories.length > 0 && (
              <motion.div
                key={selectedCategory}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
                  {(['Semua', ...activeSubcategories] as const).map((sub) => {
                    const isSubActive = selectedSubcategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSelectedSubcategory(sub)}
                        className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          isSubActive
                            ? 'bg-[#3B3B1A] text-[#E7EFC7] shadow-xs'
                            : 'bg-white text-[#3B3B1A]/80 hover:bg-[#E7EFC7] hover:text-[#3B3B1A]'
                        }`}
                      >
                        {sub === 'Semua' ? `Semua ${selectedCategory}` : sub}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-lg w-full mx-auto flex-1 bg-[#3B3B1A] rounded-t-[32px] px-4 pt-3.5 pb-28 shadow-[0_-8px_30px_-10px_rgba(59,59,26,0.25)]"
      >
        <div className="flex justify-center mb-3.5">
          <div className="w-10 h-1 rounded-full bg-[#AEC8A4]/30" />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white/95 rounded-[22px] p-2.5 space-y-2.5 animate-pulse"
              >
                <div className="aspect-square w-full rounded-2xl bg-[#E7EFC7]" />
                <div className="h-3.5 bg-[#E7EFC7] rounded-md w-3/4" />
                <div className="h-4 bg-[#E7EFC7] rounded-md w-1/2" />
                <div className="h-9 bg-[#E7EFC7] rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : filteredMenus.length > 0 ? (
          <motion.div layout className="grid grid-cols-2 gap-3.5">
            <AnimatePresence mode="popLayout">
              {filteredMenus.map((menu, index) => (
                <MenuCard key={menu.id} menu={menu} index={index} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12 bg-[#E7EFC7] rounded-2xl"
          >
            <p className="text-xs font-bold text-[#3B3B1A]">
              Menu nggak ketemu nih
            </p>
          </motion.div>
        )}
      </motion.section>

      <CartDrawer />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#F6F9EC]" />}>
      <MenuPageContent />
    </Suspense>
  );
}