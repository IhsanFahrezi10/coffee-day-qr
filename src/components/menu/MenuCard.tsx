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
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.16 } }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.3,
        delay: Math.min((index % 4) * 0.045, 0.18),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      className={`group bg-white rounded-[22px] p-2.5 flex flex-col justify-between h-full transition-shadow duration-200 ${
        quantity > 0
          ? 'ring-2 ring-[#AEC8A4] shadow-lg shadow-black/25'
          : 'shadow-md shadow-black/15 hover:shadow-xl hover:shadow-black/25'
      }`}
    >
      <div>
        {/* Div Gambar Persegi (1:1) */}
        <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#F6F9EC]">
          <img
            src={
              menu.image_url ||
              'https://placehold.co/400x400/E7EFC7/3B3B1A?text=Coffee+Day'
            }
            alt={menu.name}
            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
          />
          <span className="absolute top-2 left-2 bg-[#E7EFC7]/95 backdrop-blur-xs text-[#3B3B1A] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
            {menu.category}
          </span>

          <AnimatePresence>
            {quantity > 0 && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                className="absolute top-2 right-2 bg-[#3B3B1A] text-[#E7EFC7] text-[11px] font-extrabold w-5.5 h-5.5 rounded-full flex items-center justify-center shadow-sm tabular-nums"
              >
                {quantity}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Judul & Deskripsi */}
        <div className="mt-2.5 px-1">
          <h3 className="font-bold text-[#3B3B1A] text-sm leading-snug tracking-tight line-clamp-1 group-hover:text-[#8A784E] transition-colors">
            {menu.name}
          </h3>
          <p className="text-xs text-[#3B3B1A]/60 line-clamp-1 mt-0.5">
            {menu.description}
          </p>
        </div>
      </div>

      {/* Harga Full-Width + Tombol Terpisah di Bawahnya */}
      <div className="mt-3 pt-2 border-t border-[#F6F9EC] px-1 space-y-2">
        <p className="font-extrabold text-[#3B3B1A] text-[15px] tabular-nums tracking-tight">
          Rp {formatPrice(menu.price)}
        </p>

        <AnimatePresence mode="wait" initial={false}>
          {quantity === 0 ? (
            <motion.button
              key="add-btn"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.15 }}
              onClick={() => addItem(menu)}
              aria-label={`Tambah ${menu.name} ke keranjang`}
              className="w-full h-9 bg-[#E7EFC7] hover:bg-[#3B3B1A] text-[#3B3B1A] hover:text-[#E7EFC7] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Tambah</span>
            </motion.button>
          ) : (
            <motion.div
              key="stepper-btn"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="w-full h-9 bg-[#3B3B1A] text-[#E7EFC7] px-2 rounded-xl flex items-center justify-between"
            >
              <motion.button
                whileTap={{ scale: 0.82 }}
                onClick={() => decreaseItem(menu.id)}
                aria-label="Kurangi jumlah"
                className="w-6.5 h-6.5 flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2.2} />
              </motion.button>
              <motion.span
                key={quantity}
                initial={{ scale: 1.35, color: '#AEC8A4' }}
                animate={{ scale: 1, color: '#E7EFC7' }}
                transition={{ duration: 0.18 }}
                className="text-xs font-extrabold tabular-nums"
              >
                {quantity}
              </motion.span>
              <motion.button
                whileTap={{ scale: 0.82 }}
                onClick={() => addItem(menu)}
                aria-label="Tambah jumlah"
                className="w-6.5 h-6.5 flex items-center justify-center rounded-lg bg-[#8A784E] hover:bg-[#AEC8A4] hover:text-[#3B3B1A] text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}