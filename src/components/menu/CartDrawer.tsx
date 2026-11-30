'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  QrCode,
  Wallet,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { supabase } from '@/lib/supabase';

const QRIS_DURATION_SECONDS = 5 * 60; // 5 Menit

function SampleQrisGraphic() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-44 h-44 text-[#3B3B1A]"
      fill="currentColor"
      aria-label="Kode QRIS Pembayaran"
    >
      {/* Finder Top-Left */}
      <path d="M10 10h32v32H10V10zm6 6v20h20V16H16zm5 5h10v10H21V21z" />
      {/* Finder Top-Right */}
      <path d="M78 10h32v32H78V10zm6 6v20h20V16H84zm5 5h10v10H89V21z" />
      {/* Finder Bottom-Left */}
      <path d="M10 78h32v32H10V78zm6 6v20h20V84H16zm5 5h10v10H21V89z" />

      {/* Data Modules */}
      <rect x="48" y="10" width="6" height="6" rx="1" />
      <rect x="60" y="10" width="12" height="6" rx="1" />
      <rect x="48" y="22" width="12" height="6" rx="1" />
      <rect x="66" y="22" width="6" height="12" rx="1" />
      <rect x="48" y="34" width="6" height="8" rx="1" />

      <rect x="10" y="48" width="12" height="6" rx="1" />
      <rect x="28" y="48" width="6" height="12" rx="1" />
      <rect x="40" y="48" width="14" height="6" rx="1" />
      <rect x="66" y="48" width="12" height="6" rx="1" />
      <rect x="84" y="48" width="6" height="12" rx="1" />
      <rect x="96" y="48" width="14" height="6" rx="1" />

      <rect x="10" y="60" width="6" height="12" rx="1" />
      <rect x="22" y="66" width="18" height="6" rx="1" />
      <rect x="46" y="66" width="6" height="12" rx="1" />
      <rect x="68" y="66" width="12" height="6" rx="1" />
      <rect x="96" y="66" width="14" height="6" rx="1" />

      <rect x="48" y="84" width="12" height="6" rx="1" />
      <rect x="66" y="78" width="6" height="14" rx="1" />
      <rect x="78" y="84" width="14" height="6" rx="1" />
      <rect x="98" y="78" width="12" height="12" rx="1" />

      <rect x="48" y="96" width="6" height="14" rx="1" />
      <rect x="60" y="102" width="18" height="8" rx="1" />
      <rect x="84" y="96" width="12" height="14" rx="1" />
      <rect x="102" y="96" width="8" height="14" rx="1" />

      {/* Center Coffee Day Emblem */}
      <rect x="51" y="51" width="18" height="18" rx="4" fill="#E7EFC7" />
      <circle cx="60" cy="60" r="5" fill="#8A784E" />
    </svg>
  );
}

export default function CartDrawer() {
  const router = useRouter();
  const {
    items,
    tableNumber,
    addItem,
    decreaseItem,
    clearCart,
    getTotalPrice,
    getTotalItems,
  } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'QRIS Instant' | 'Tunai Kasir'>('QRIS Instant');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Pop-up QRIS 5 Menit
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QRIS_DURATION_SECONDS);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Countdown timer 5 menit saat modal QRIS terbuka
  useEffect(() => {
    if (!showQrisModal) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [showQrisModal]);

  if (!mounted) return null;

  const totalItems = getTotalItems();
  const totalPrice = getTotalPrice();

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, '0');
    const secs = (totalSec % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const submitOrderToDatabase = async () => {
    setIsSubmitting(true);
    const trimmedNotes = orderNotes.trim();
    const basePayload = {
      table_number: tableNumber,
      customer_name: customerName.trim() || `Tamu Meja ${tableNumber}`,
      items,
      total_price: totalPrice,
      payment_method: paymentMethod,
      status: 'paid' as const,
    };

    try {
      let { data, error } = await supabase
        .from('orders')
        .insert([
          trimmedNotes ? { ...basePayload, notes: trimmedNotes } : basePayload,
        ])
        .select()
        .single();

      // Fallback otomatis jika kolom `notes` belum ditambahkan di tabel Supabase
      if (error && trimmedNotes && error.message?.toLowerCase().includes('notes')) {
        const retry = await supabase
          .from('orders')
          .insert([basePayload])
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw error;

      // Simpan catatan di localStorage sebagai cadangan agar selalu tampil di resi
      if (trimmedNotes && data?.id) {
        try {
          localStorage.setItem(`order-note-${data.id}`, trimmedNotes);
        } catch {
          // ignore storage quota errors
        }
      }

      clearCart();
      setShowQrisModal(false);
      setIsOpen(false);
      setOrderNotes('');
      router.push(`/order/${data.id}`);
    } catch (err) {
      console.error('Gagal membuat pesanan:', err);
      alert('Gagal nyambung ke database. Cek koneksi atau .env.local Supabase kamu ya!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckoutClick = () => {
    if (paymentMethod === 'QRIS Instant') {
      setSecondsLeft(QRIS_DURATION_SECONDS);
      setShowQrisModal(true);
      return;
    }
    submitOrderToDatabase();
  };

  return (
    <>
      {/* Floating Cart Bar */}
      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none"
          >
            <div className="max-w-lg mx-auto pointer-events-auto">
              <motion.button
                key={totalItems}
                initial={{ scale: 0.97 }}
                animate={{ scale: 1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                onClick={() => setIsOpen(true)}
                className="w-full bg-[#E7EFC7] hover:bg-[#DCE7B2] text-[#3B3B1A] rounded-2xl p-2.5 pl-3.5 shadow-xl shadow-black/25 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-[#3B3B1A] p-2.5 rounded-xl relative">
                    <ShoppingBag className="w-4 h-4 text-[#E7EFC7]" strokeWidth={1.9} />
                    <motion.span
                      key={`badge-${totalItems}`}
                      initial={{ scale: 1.4 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1.5 -right-1.5 bg-[#8A784E] text-white text-[10px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center tabular-nums"
                    >
                      {totalItems}
                    </motion.span>
                  </div>
                  <p className="font-extrabold text-base text-[#3B3B1A] tabular-nums tracking-tight">
                    Rp {formatPrice(totalPrice)}
                  </p>
                </div>
                <span className="font-extrabold text-xs bg-[#3B3B1A] text-[#E7EFC7] px-4 py-2.5 rounded-xl flex items-center gap-1.5">
                  <span>Bayar</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                </span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Sheet Drawer Checkout */}
      <AnimatePresence>
        {isOpen && totalItems > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3B3B1A]/60 backdrop-blur-xs p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 340 }}
              className="bg-white w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl"
            >
              {/* Handle Indicator */}
              <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
                <div className="w-10 h-1 bg-[#AEC8A4]/70 rounded-full" />
              </div>

              <div className="px-5 py-3.5 border-b border-[#E7EFC7] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-[#3B3B1A] text-base tracking-tight">
                    Pesanan
                  </h2>
                  <span className="text-xs font-extrabold text-[#3B3B1A] bg-[#E7EFC7] px-2.5 py-0.5 rounded-full tabular-nums">
                    #{tableNumber}
                  </span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.88 }}
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full bg-[#F6F9EC] text-[#3B3B1A] hover:bg-[#E7EFC7] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </motion.button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
                {/* Daftar Item Keranjang */}
                <div className="space-y-2.5">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 16, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center justify-between gap-3 bg-[#F6F9EC] p-2.5 rounded-2xl"
                      >
                        <img
                          src={
                            item.image_url ||
                            'https://placehold.co/200x200/E7EFC7/3B3B1A?text=Coffee+Day'
                          }
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover bg-[#E7EFC7] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-[#3B3B1A] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#8A784E] font-extrabold tabular-nums mt-0.5">
                            Rp {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-white px-2 py-1.5 rounded-xl shrink-0">
                          <motion.button
                            whileTap={{ scale: 0.8 }}
                            onClick={() => decreaseItem(item.id)}
                            className="text-[#3B3B1A] hover:text-[#8A784E] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                          </motion.button>
                          <span className="text-xs font-extrabold text-[#3B3B1A] tabular-nums min-w-[16px] text-center">
                            {item.quantity}
                          </span>
                          <motion.button
                            whileTap={{ scale: 0.8 }}
                            onClick={() => addItem(item)}
                            className="text-[#3B3B1A] hover:text-[#8A784E] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Nama Pemesan & Catatan (Keduanya Opsional) */}
                <div className="space-y-2.5">
                  <input
                    type="text"
                    placeholder="Nama pemesan (opsional)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F6F9EC] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40 text-[#3B3B1A] placeholder:text-[#3B3B1A]/40"
                  />

                  <textarea
                    rows={2}
                    placeholder="Catatan pesanan (opsional, misal: less sugar, es dipisah)"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm bg-[#F6F9EC] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40 text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 resize-none"
                  />
                </div>

                {/* Metode Pembayaran */}
                <div className="grid grid-cols-2 gap-2.5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setPaymentMethod('QRIS Instant')}
                    className={`p-3 rounded-2xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      paymentMethod === 'QRIS Instant'
                        ? 'bg-[#E7EFC7] text-[#3B3B1A]'
                        : 'bg-[#F6F9EC] text-[#3B3B1A]/70'
                    }`}
                  >
                    <QrCode className="w-4 h-4 shrink-0 text-[#8A784E]" strokeWidth={1.9} />
                    <span className="text-xs font-bold">QRIS Instant</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setPaymentMethod('Tunai Kasir')}
                    className={`p-3 rounded-2xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      paymentMethod === 'Tunai Kasir'
                        ? 'bg-[#E7EFC7] text-[#3B3B1A]'
                        : 'bg-[#F6F9EC] text-[#3B3B1A]/70'
                    }`}
                  >
                    <Wallet className="w-4 h-4 shrink-0 text-[#8A784E]" strokeWidth={1.9} />
                    <span className="text-xs font-bold">Tunai Kasir</span>
                  </motion.button>
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-[#E7EFC7] bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[#3B3B1A]/70 font-medium text-xs">Total</span>
                  <span className="font-extrabold text-[#3B3B1A] text-base sm:text-lg tabular-nums">
                    Rp {formatPrice(totalPrice)}
                  </span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCheckoutClick}
                  disabled={isSubmitting}
                  className="w-full bg-[#3B3B1A] hover:bg-[#2A2A12] disabled:bg-[#AEC8A4] text-[#E7EFC7] font-bold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      <span>Bayar Sekarang</span>
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pop-up QRIS dengan Countdown 5 Menit */}
      <AnimatePresence>
        {showQrisModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-[#3B3B1A]/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="bg-white w-full max-w-sm rounded-[28px] p-5 shadow-2xl space-y-4"
            >
              {/* Header Pop-up QR */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A784E]">
                    QRIS Instant • Meja {tableNumber}
                  </span>
                  <h3 className="font-extrabold text-[#3B3B1A] text-base tracking-tight">
                    Scan untuk Membayar
                  </h3>
                </div>
                <button
                  onClick={() => setShowQrisModal(false)}
                  disabled={isSubmitting}
                  className="p-2 rounded-full bg-[#F6F9EC] text-[#3B3B1A] hover:bg-[#E7EFC7] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>

              {/* Countdown 5 Menit */}
              <div
                className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between ${
                  secondsLeft > 0
                    ? 'bg-[#E7EFC7] text-[#3B3B1A]'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Clock className="w-4 h-4 text-[#8A784E]" strokeWidth={2} />
                  <span>
                    {secondsLeft > 0
                      ? 'Selesaikan pembayaran dalam'
                      : 'Waktu pembayaran habis'}
                  </span>
                </div>
                <span className="font-extrabold text-sm tabular-nums bg-white/80 px-2.5 py-0.5 rounded-lg">
                  {formatCountdown(secondsLeft)}
                </span>
              </div>

              {/* Kartu QR Contoh */}
              <div className="bg-[#F6F9EC] rounded-3xl p-4 flex flex-col items-center justify-center space-y-2.5">
                <div className="bg-white p-3.5 rounded-2xl shadow-xs relative">
                  <SampleQrisGraphic />
                  {secondsLeft === 0 && (
                    <div className="absolute inset-0 bg-white/90 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center p-3 text-center">
                      <p className="text-xs font-extrabold text-[#3B3B1A] mb-2">
                        QR Kedaluwarsa
                      </p>
                      <button
                        onClick={() => setSecondsLeft(QRIS_DURATION_SECONDS)}
                        className="bg-[#3B3B1A] text-[#E7EFC7] text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Perbarui QR</span>
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-[10px] font-bold tracking-wider text-[#8A784E]">
                  COFFEE DAY • NMID ID2026001122
                </p>
              </div>

              {/* Nominal Pembayaran */}
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-medium text-[#3B3B1A]/70">
                  Total Tagihan
                </span>
                <span className="text-lg font-extrabold text-[#3B3B1A] tabular-nums">
                  Rp {formatPrice(totalPrice)}
                </span>
              </div>

              {/* Tombol Konfirmasi Bayar */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={submitOrderToDatabase}
                disabled={isSubmitting || secondsLeft === 0}
                className="w-full bg-[#3B3B1A] hover:bg-[#2A2A12] disabled:bg-[#AEC8A4] text-[#E7EFC7] font-bold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                    <span>Konfirmasi Sudah Bayar</span>
                  </>
                )}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}