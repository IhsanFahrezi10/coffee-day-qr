'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  Coffee,
  Flame,
  Utensils,
  CupSoda,
  Award,
  Percent,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import MenuCard from '@/components/menu/MenuCard';
import CartDrawer from '@/components/menu/CartDrawer';

const HERO_SLIDES = [
  {
    id: 'motto',
    badge: 'COFFEE DAY MOTTO',
    title: 'Freshly brewed, served straight to your table.',
    desc: 'Setiap cangkir diracik hangat dengan biji pilihan untuk menemani harimu.',
    icon: Coffee,
    gradient: 'from-[#3B3B1A] via-[#4C4B24] to-[#8A784E]',
  },
  {
    id: 'signature',
    badge: 'SIGNATURE FAVORITE',
    title: 'Signature Beef Burger & Truffle Pasta',
    desc: 'Menu andalan chef Coffee Day dengan cita rasa gurih dan autentik.',
    icon: Award,
    gradient: 'from-[#3B3B1A] to-[#6E5F3D]',
  },
  {
    id: 'promo',
    badge: 'PROMO HARI INI',
    title: 'Hemat 20% Semua Varian Iced Latte!',
    desc: 'Nikmati kesegaran Iced Caramel Macchiato langsung dari mejamu.',
    icon: Percent,
    gradient: 'from-[#4A4922] to-[#8A784E]',
  },
  {
    id: 'new',
    badge: 'MENU BARU',
    title: 'Cobain Matcha Oat Latte Terbaru Kami',
    desc: 'Perpaduan bubuk matcha Jepang premium dan susu oat yang creamy.',
    icon: Sparkles,
    gradient: 'from-[#3B3B1A] via-[#596846] to-[#8A784E]',
  },
];

const CATEGORIES = [
  { name: 'Semua', icon: Flame },
  { name: 'Makanan', icon: Utensils },
  { name: 'Minuman', icon: CupSoda },
];

function CafeTableIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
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
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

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

  const displayTable = mounted ? tableNumber : '01';
  const currentSlide = HERO_SLIDES[slideIndex];
  const SlideIcon = currentSlide.icon;

  const filteredMenus = menus.filter((menu) => {
    const matchCategory =
      selectedCategory === 'Semua' ||
      (selectedCategory === 'Makanan' &&
        (menu.category === 'Makanan' || menu.category === 'Snack')) ||
      menu.category === selectedCategory;

    const matchSearch = menu.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    return matchCategory && matchSearch;
  });

  return (
    <main className="min-h-screen bg-[#F6F9EC] flex flex-col">
      {/* Slim Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#F6F9EC]/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 rounded-xl bg-[#3B3B1A] flex items-center justify-center text-[#E7EFC7]">
              <Coffee className="w-4 h-4" />
            </div>
            <h1 className="font-extrabold text-[#3B3B1A] text-base tracking-tight">
              Coffee Day<span className="text-[#8A784E]">.</span>
            </h1>
          </motion.div>

          {/* Icon-Only Table Badge */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            title={`Nomor Meja ${displayTable}`}
            aria-label={`Nomor Meja ${displayTable}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3 py-1 rounded-full"
          >
            <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums tracking-tight">
              {displayTable}
            </span>
          </motion.div>
        </div>
      </header>

      {/* Top Section: Auto-Sliding Banner, Search & Circular Categories */}
      <div className="max-w-3xl w-full mx-auto px-3.5 sm:px-4 pt-2 pb-4 space-y-3.5">
        {/* Sliding Card (Auto-ganti tiap 3 detik) */}
        <section
          className={`bg-gradient-to-r ${currentSlide.gradient} rounded-2xl p-4 text-[#E7EFC7] shadow-sm shadow-[#3B3B1A]/15 relative overflow-hidden transition-colors duration-500`}
        >
          <div className="min-h-[68px] sm:min-h-[72px] flex items-center justify-between gap-3 relative z-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 min-w-0"
              >
                <span className="inline-block bg-[#E7EFC7]/15 text-[#E7EFC7] text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-full mb-1">
                  {currentSlide.badge}
                </span>
                <h2 className="font-extrabold text-xs sm:text-sm text-white tracking-tight line-clamp-1">
                  {currentSlide.title}
                </h2>
                <p className="text-[11px] text-[#E7EFC7]/85 line-clamp-1 mt-0.5">
                  {currentSlide.desc}
                </p>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.div
                key={`icon-${currentSlide.id}`}
                initial={{ scale: 0.7, opacity: 0, rotate: -12 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.7, opacity: 0, rotate: 12 }}
                transition={{ duration: 0.28 }}
                className="w-11 h-11 rounded-2xl bg-[#E7EFC7]/15 flex items-center justify-center text-[#E7EFC7] shrink-0"
              >
                <SlideIcon className="w-5 h-5" />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slide Dots Indicator */}
          <div className="flex items-center gap-1.5 mt-2.5 relative z-10">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === slideIndex
                    ? 'w-5 bg-[#E7EFC7]'
                    : 'w-1.5 bg-[#E7EFC7]/35 hover:bg-[#E7EFC7]/60'
                }`}
              />
            ))}
          </div>

          <div className="absolute -right-6 -bottom-8 w-28 h-28 bg-[#AEC8A4]/15 rounded-full pointer-events-none" />
        </section>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8A784E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl text-xs sm:text-sm text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40 transition-shadow"
          />
        </div>

        {/* Pengelompokan Makanan: Logo dalam Card Lingkaran + Judul Kecil */}
        <div className="flex items-center justify-center gap-5 sm:gap-7 pt-0.5">
          {CATEGORIES.map(({ name, icon: Icon }) => {
            const active = selectedCategory === name;
            return (
              <motion.button
                key={name}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedCategory(name)}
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
                  <Icon className="w-5 h-5 relative z-10" />
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] tracking-tight transition-colors ${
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
      </div>

      {/* Section Card Menu dengan Background Hijau Gelap (#3B3B1A) & Tanpa Stroke */}
      <section className="max-w-3xl w-full mx-auto flex-1 bg-[#3B3B1A] rounded-t-[28px] sm:rounded-t-[32px] px-3.5 sm:px-5 pt-4 pb-28">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white/95 rounded-2xl p-2.5 space-y-2.5 animate-pulse"
              >
                <div className="aspect-square w-full rounded-xl bg-[#E7EFC7]" />
                <div className="h-3 bg-[#E7EFC7] rounded-md w-3/4" />
                <div className="h-6 bg-[#E7EFC7] rounded-xl w-full mt-2" />
              </div>
            ))}
          </div>
        ) : filteredMenus.length > 0 ? (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5"
          >
            {filteredMenus.map((menu, index) => (
              <MenuCard key={menu.id} menu={menu} index={index} />
            ))}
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
      </section>

      {/* Drawer Keranjang & Bypass Bayar */}
      <CartDrawer />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F9EC]" />}>
      <MenuPageContent />
    </Suspense>
  );
}