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
  MapPin,
  QrCode,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import MenuCard from '@/components/menu/MenuCard';
import CartDrawer from '@/components/menu/CartDrawer';
import BrandLogo from '@/components/ui/BrandLogo';
import { getHeroSlideImage } from '@/lib/menuVisual';

const CAFE_ADDRESS =
  'Jl. Sultan Hasanuddin No.9, Satria, Kec. Binjai Kota, Kota Binjai, Sumatera Utara 20741';

const HERO_SLIDES = [
  {
    id: 'sanger-arabica',
    badge: 'BEST SELLER • KOPI',
    title: 'Sanger Arabica (Hot / Ice)',
    desc: 'Kopi arabika khas dengan susu kental manis racikan Coffee Day.',
    emoji: '☕',
    image: '',
  },
  {
    id: 'nasi-ayam-bakar-jimbaran',
    badge: 'NASI KOMBINASI',
    title: 'Nasi Ayam Bakar Jimbaran',
    desc: 'Ayam bakar berbumbu Jimbaran hangat disajikan dengan nasi & sambal.',
    emoji: '🍗',
    image: '',
  },
  {
    id: 'iced-brown-sugar-latte',
    badge: 'BEST SELLER • DINGIN',
    title: 'Iced Brown Sugar Coffee Latte',
    desc: 'Perpaduan kopi latte dingin dan manis legit gula aren.',
    emoji: '🧊',
    image: '',
  },
  {
    id: 'gurame-sambal-pecak',
    badge: 'NEW HOT MENU',
    title: 'Gurame Sambal Pecak',
    desc: 'Gurame renyah dengan sambal pecak pedas segar cabai & jeruk nipis.',
    emoji: '🐟',
    image: '',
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
    n.includes('spice') ||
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

function normalizeTableCode(raw: string): string {
  const cleaned = raw.trim();
  return /^\d+$/.test(cleaned) ? cleaned.padStart(2, '0') : cleaned;
}

function MenuPageContent() {
  const searchParams = useSearchParams();
  const { tableNumber, setTableNumber } = useCartStore();

  const rawMejaParam = searchParams.get('meja') || searchParams.get('table');
  const resolvedQrTable = rawMejaParam ? normalizeTableCode(rawMejaParam) : null;

  const [mounted, setMounted] = useState(false);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [qrSplashVisible, setQrSplashVisible] = useState(true);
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
    if (resolvedQrTable) {
      setTableNumber(resolvedQrTable);
    }
  }, [resolvedQrTable, setTableNumber]);

  // Sinkron ulang kalau Zustand persist baru selesai rehydrate dari localStorage
  useEffect(() => {
    if (mounted && resolvedQrTable && tableNumber !== resolvedQrTable) {
      setTableNumber(resolvedQrTable);
    }
  }, [mounted, resolvedQrTable, tableNumber, setTableNumber]);

  useEffect(() => {
    const splashDuration = resolvedQrTable ? 1150 : 650;
    const timer = setTimeout(() => {
      setQrSplashVisible(false);
    }, splashDuration);

    return () => clearTimeout(timer);
  }, [resolvedQrTable]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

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

  const displayTable = resolvedQrTable || (mounted ? tableNumber : '01');
  const currentSlide = HERO_SLIDES[slideIndex];
  const slideImageSrc = getHeroSlideImage(
    currentSlide.title,
    currentSlide.badge,
    currentSlide.emoji,
    currentSlide.image
  );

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
      {/* Animasi Loading saat Akses dari Kode QR */}
      <AnimatePresence>
        {qrSplashVisible && (
          <motion.div
            key="qr-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="fixed inset-0 z-70 bg-[#3B3B1A] text-[#E7EFC7] flex flex-col items-center justify-center px-6"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="flex flex-col items-center text-center space-y-3"
            >
              <div className="relative p-3 rounded-3xl bg-[#F6F9EC] shadow-xl">
                <BrandLogo className="w-12 h-12 object-contain" />
                <motion.span
                  animate={{ scale: [1, 1.25, 1] }}
                  transition={{ repeat: Infinity, duration: 1.3 }}
                  className="absolute -bottom-1.5 -right-1.5 bg-[#8A784E] text-white p-1.5 rounded-full shadow-md"
                >
                  <QrCode className="w-3.5 h-3.5" />
                </motion.span>
              </div>

              <div>
                <h2 className="font-extrabold text-xl tracking-tight text-white">
                  Coffee Day<span className="text-[#AEC8A4]">.</span>
                </h2>
                <p className="text-xs text-[#E7EFC7]/85 mt-0.5 font-medium">
                  {resolvedQrTable
                    ? `QR Meja #${displayTable} terdeteksi • Menyiapkan menu...`
                    : 'Menyiapkan daftar menu...'}
                </p>
              </div>

              <div className="w-40 h-1.5 rounded-full bg-white/15 overflow-hidden mt-1">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ repeat: Infinity, duration: 0.95, ease: 'easeInOut' }}
                  className="w-1/2 h-full rounded-full bg-[#AEC8A4]"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Rapi: Logo & Nama Kafe Seimbang */}
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
          isDocked
            ? 'bg-[#F6F9EC]/92 backdrop-blur-xl'
            : 'bg-[#F6F9EC]/85 backdrop-blur-md'
        }`}
      >
        <div className="max-w-lg mx-auto h-[56px] px-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <BrandLogo className="w-7 h-7 object-contain shrink-0" />
            <h1 className="font-extrabold text-[#3B3B1A] text-base tracking-tight leading-none">
              Coffee Day<span className="text-[#8A784E]">.</span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            title={`Nomor Meja ${displayTable}`}
            aria-label={`Nomor Meja ${displayTable}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3 py-1 rounded-full"
          >
            <CafeTableIcon className="w-3.5 h-3.5 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums tracking-tight">
              {displayTable}
            </span>
          </motion.div>
        </div>
      </header>

      {/* Hero Banner Menu Asli */}
      <div className="max-w-lg w-full mx-auto px-4 pt-1 pb-1.5 overflow-hidden">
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
              src={slideImageSrc}
              alt={currentSlide.title}
              initial={{ opacity: 0, scale: 1.07 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-r from-[#3B3B1A]/95 via-[#3B3B1A]/75 to-[#3B3B1A]/20" />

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

        {/* Lokasi Kafe */}
        <div className="mt-2 bg-white/85 border border-[#E7EFC7] rounded-2xl px-3 py-2 flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-[#8A784E] shrink-0 mt-0.5" strokeWidth={2} />
          <p className="text-[11px] text-[#3B3B1A]/80 leading-snug">
            <span className="font-bold text-[#3B3B1A]">Lokasi: </span>
            {CAFE_ADDRESS}
          </p>
        </div>
      </div>

      {/* Sticky Search + Kategori Utama + Sub-Kategori Olahan */}
      <div
        className={`sticky top-[56px] z-30 w-full transition-all duration-200 ${
          isDocked
            ? 'bg-[#F6F9EC]/92 backdrop-blur-xl shadow-[0_12px_24px_-12px_rgba(59,59,26,0.22)]'
            : 'bg-[#F6F9EC]'
        }`}
      >
        <div className="max-w-lg mx-auto px-4 pt-2 pb-3.5 space-y-3">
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

      {/* Daftar Menu */}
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