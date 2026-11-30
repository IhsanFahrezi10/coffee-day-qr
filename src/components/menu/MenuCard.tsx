'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { MenuItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';

interface MenuCardProps {
  menu: MenuItem;
  index?: number;
}

export default function MenuCard({ menu, index = 0 }: MenuCardProps) {
  const { items, addItem, decreaseItem } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const cartItem = mounted ? items.find((item) => item.id === menu.id) : undefined;
  const quantity = cartItem ? cartItem.quantity : 0;

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -3 }}
      className="group bg-white rounded-2xl p-2 shadow-md shadow-black/15 transition-transform duration-200 flex flex-col justify-between h-full"
    >
      <div>
        {/* Thumbnail Persegi (1:1) */}
        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#F6F9EC]">
          <img
            src={
              menu.image_url ||
              'https://placehold.co/400x400/E7EFC7/3B3B1A?text=Coffee+Day'
            }
            alt={menu.name}
            className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-500 ease-out"
          />
          <span className="absolute top-1.5 left-1.5 bg-[#E7EFC7]/95 backdrop-blur-xs text-[#3B3B1A] text-[9px] font-bold px-2 py-0.5 rounded-full">
            {menu.category}
          </span>

          <AnimatePresence>
            {quantity > 0 && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                className="absolute top-1.5 right-1.5 bg-[#3B3B1A] text-[#E7EFC7] text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center shadow-sm tabular-nums"
              >
                {quantity}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Judul & Deskripsi 1 Baris */}
        <div className="mt-2 px-1">
          <h3 className="font-bold text-[#3B3B1A] text-xs sm:text-sm tracking-tight line-clamp-1 group-hover:text-[#8A784E] transition-colors">
            {menu.name}
          </h3>
          <p className="text-[11px] text-[#3B3B1A]/65 line-clamp-1 mt-0.5">
            {menu.description}
          </p>
        </div>
      </div>

      {/* Harga & Tombol Ikon Rata Kanan */}
      <div className="mt-2.5 pt-2 border-t border-[#F6F9EC] px-1 flex items-center justify-between gap-1.5">
        <p className="font-extrabold text-[#3B3B1A] text-xs sm:text-sm tabular-nums tracking-tight truncate">
          Rp {formatPrice(menu.price)}
        </p>

        <div className="shrink-0 ml-auto">
          <AnimatePresence mode="wait" initial={false}>
            {quantity === 0 ? (
              <motion.button
                key="add-btn"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                onClick={() => addItem(menu)}
                aria-label={`Tambah ${menu.name}`}
                title="Tambah ke keranjang"
                className="w-7 h-7 sm:w-8 sm:h-8 bg-[#8A784E] hover:bg-[#3B3B1A] text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </motion.button>
            ) : (
              <motion.div
                key="stepper-btn"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                className="flex items-center gap-1 bg-[#3B3B1A] text-[#E7EFC7] p-1 rounded-xl"
              >
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={() => decreaseItem(menu.id)}
                  aria-label="Kurangi jumlah"
                  className="w-5 h-5 flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <Minus className="w-3 h-3 stroke-[2.5]" />
                </motion.button>
                <motion.span
                  key={quantity}
                  initial={{ scale: 1.35, color: '#AEC8A4' }}
                  animate={{ scale: 1, color: '#E7EFC7' }}
                  transition={{ duration: 0.2 }}
                  className="text-[11px] font-extrabold tabular-nums min-w-[14px] text-center"
                >
                  {quantity}
                </motion.span>
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={() => addItem(menu)}
                  aria-label="Tambah jumlah"
                  className="w-5 h-5 flex items-center justify-center rounded-lg bg-[#8A784E] hover:bg-[#AEC8A4] hover:text-[#3B3B1A] text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[2.5]" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}