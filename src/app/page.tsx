'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Coffee,
  Flame,
  Utensils,
  CupSoda,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import MenuCard from '@/components/menu/MenuCard';
import CartDrawer from '@/components/menu/CartDrawer';

// Ganti URL `image` di bawah dengan foto makanan/minuman kamu sendiri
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
    <div className="min-h-[100dvh] bg-[#E5ECD2] sm:py-5 sm:px-4 flex justify-center">
      {/* iPhone Viewport Shell */}
      <main className="w-full max-w-[430px] min-h-[100dvh] sm:min-h-[852px] bg-[#F6F9EC] sm:rounded-[46px] sm:border-[9px] sm:border-[#242410] sm:shadow-[0_24px_65px_-15px_rgba(59,59,26,0.35)] flex flex-col relative overflow-x-clip">
        {/* Dynamic Island Accent (Desktop Preview) */}
        <div className="hidden sm:flex justify-center pt-2.5 pb-0.5 bg-[#F6F9EC]">
          <div className="w-26 h-6 bg-[#1C1C0D] rounded-full flex items-center justify-end px-2.5">
            <span className="w-2 h-2 rounded-full bg-[#3B3B1A] ring-1 ring-[#8A784E]/40" />
          </div>
        </div>

        {/* iOS Sticky Translucent Header */}
        <header className="sticky top-0 z-30 bg-[#F6F9EC]/85 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-2xl bg-[#3B3B1A] flex items-center justify-center text-[#E7EFC7] shadow-xs">
              <Coffee className="w-4 h-4" />
            </div>
            <h1 className="font-extrabold text-[#3B3B1A] text-[17px] tracking-tight">
              Coffee Day<span className="text-[#8A784E]">.</span>
            </h1>
          </motion.div>

          {/* Icon-Only Table Pill */}
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            title={`Nomor Meja ${displayTable}`}
            aria-label={`Nomor Meja ${displayTable}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3 py-1.5 rounded-full"
          >
            <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums tracking-tight">
              {displayTable}
            </span>
          </motion.div>
        </header>

        {/* Top Content: Full-Bleed Photo Slider, Dual-Stroke Search & Circle Categories */}
        <div className="px-4 pt-1 pb-4 space-y-4">
          {/* Sliding Card dengan Foto Langsung di Dalam Div (Full-Bleed Background) */}
          <section className="relative h-[168px] rounded-[26px] overflow-hidden bg-[#3B3B1A] shadow-md shadow-[#3B3B1A]/15">
            <AnimatePresence mode="wait">
              <motion.img
                key={`bg-${currentSlide.id}`}
                src={currentSlide.image}
                alt={currentSlide.title}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </AnimatePresence>

            {/* Overlay gradasi biar teks kontras & kebaca */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#3B3B1A]/95 via-[#3B3B1A]/75 to-[#3B3B1A]/20" />

            <div className="relative z-10 h-full p-4 flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                  className="max-w-[78%]"
                >
                  <span className="inline-block bg-[#E7EFC7]/20 backdrop-blur-xs text-[#E7EFC7] text-[9px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
                    {currentSlide.badge}
                  </span>
                  <h2 className="font-extrabold text-[15px] text-white tracking-tight leading-snug line-clamp-2">
                    {currentSlide.title}
                  </h2>
                  <p className="text-[11px] text-[#E7EFC7]/90 line-clamp-2 mt-1 leading-relaxed">
                    {currentSlide.desc}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Slide Dots Indicator */}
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
          </section>

          {/* Search Bar dengan Animasi Dual-Line Stroke Berjalan */}
          <div className="relative rounded-2xl p-[2px] overflow-hidden bg-[#AEC8A4]/35 shadow-2xs">
            {/* Dua garis berjalan mengelilingi border search bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-180%] animate-dual-stroke"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg 55deg, #8A784E 75deg, #3B3B1A 115deg, transparent 135deg 235deg, #8A784E 255deg, #3B3B1A 295deg, transparent 315deg 360deg)',
              }}
            />
            <div className="relative bg-white rounded-[14px] flex items-center">
              <Search className="w-4 h-4 text-[#8A784E] ml-3.5 shrink-0" />
              <input
                type="text"
                placeholder="Cari kopi atau makanan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-2.5 pr-4 py-2.5 bg-transparent text-xs text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Kategori Lingkaran + Judul Kecil */}
          <div className="flex items-center justify-center gap-6 pt-0.5">
            {CATEGORIES.map(({ name, icon: Icon }) => {
              const active = selectedCategory === name;
              return (
                <motion.button
                  key={name}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setSelectedCategory(name)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <div
                    className={`relative w-13 h-13 rounded-full flex items-center justify-center transition-colors ${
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
        </div>

        {/* Section Card Menu Hijau Gelap (#3B3B1A) Sudut Atas Membulat */}
        <section className="flex-1 bg-[#3B3B1A] rounded-t-[32px] px-3.5 pt-4 pb-28">
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white/95 rounded-[22px] p-2.5 space-y-2.5 animate-pulse"
                >
                  <div className="aspect-square w-full rounded-2xl bg-[#E7EFC7]" />
                  <div className="h-3 bg-[#E7EFC7] rounded-md w-3/4" />
                  <div className="h-4 bg-[#E7EFC7] rounded-md w-1/2" />
                  <div className="h-8 bg-[#E7EFC7] rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : filteredMenus.length > 0 ? (
            <motion.div layout className="grid grid-cols-2 gap-3">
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

        {/* iOS Home Indicator Bar */}
        <div className="pointer-events-none fixed bottom-1.5 inset-x-0 z-30 flex justify-center">
          <div className="w-32 h-1 bg-[#E7EFC7]/40 rounded-full" />
        </div>
      </main>

      {/* Drawer Keranjang & Bypass Bayar */}
      <CartDrawer />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#F6F9EC]" />}>
      <MenuPageContent />
    </Suspense>
  );
}