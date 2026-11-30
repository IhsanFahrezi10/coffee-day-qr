'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Clock,
  ArrowLeft,
  Star,
  Send,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';

function IconCheckNode({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function IconBrewNode({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M7 3v2.5M12 2.5v3M17 3v2.5" />
      <path d="M4 10h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3Z" />
      <path d="M3 10h18" />
    </svg>
  );
}

function IconServeNode({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M12 5a7 7 0 0 1 7 7H5a7 7 0 0 1 7-7Z" />
      <path d="M12 3v2" />
      <path d="M3 15.5h18" />
      <path d="M6 18.5h12" />
    </svg>
  );
}

function IconReceiptDownload({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M12 8v6" />
      <path d="M9.5 11.5L12 14l2.5-2.5" />
    </svg>
  );
}

function IconReorderCup({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8Z" />
      <path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2" />
      <path d="M8.5 4.5h4" />
      <path d="M10.5 2.5v4" />
    </svg>
  );
}

const STEPS = [
  {
    key: 'paid',
    label: 'Diterima',
    headline: 'Pesanan Diterima',
    subline: 'Antrean masuk ke meja barista & dapur',
    Icon: IconCheckNode,
  },
  {
    key: 'preparing',
    label: 'Dimasak',
    headline: 'Sedang Dimasak',
    subline: 'Pesananmu sedang diracik segar sekarang',
    Icon: IconBrewNode,
  },
  {
    key: 'ready',
    label: 'Selesai',
    headline: 'Pesanan Selesai',
    subline: 'Hidangan siap & segera diantar ke mejamu',
    Icon: IconServeNode,
  },
];

function OrderStatusContent() {
  const params = useParams();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [orderNote, setOrderNote] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewSubmitted, setReviewSubmitted] = useState<boolean>(false);

  useEffect(() => {
    if (!orderId) return;

    try {
      const savedNote = localStorage.getItem(`order-note-${orderId}`);
      if (savedNote) {
        setOrderNote(savedNote);
      }
      const savedReview = localStorage.getItem(`order-review-${orderId}`);
      if (savedReview) {
        const parsed = JSON.parse(savedReview);
        if (parsed?.rating) setRating(parsed.rating);
        if (typeof parsed?.feedback === 'string') setFeedbackText(parsed.feedback);
        setReviewSubmitted(true);
      }
    } catch {
      // ignore storage errors
    }

    async function fetchOrder() {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (data) {
        setOrder(data);
        if (data.notes) {
          setOrderNote(data.notes);
        }
      }
      setLoading(false);
    }
    fetchOrder();

    const channel = supabase
      .channel(`order-status-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          const updated = payload.new as Order;
          setOrder(updated);
          if (updated.notes) {
            setOrderNote(updated.notes);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  const handleDownloadReceipt = () => {
    if (!order) return;
    setDownloadingReceipt(true);

    try {
      const width = 640;
      const baseHeight = 520;
      const itemHeight = 42;
      const noteExtra = orderNote ? 56 : 0;
      const height = baseHeight + order.items.length * itemHeight + noteExtra;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#F6F9EC';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#3B3B1A';
      ctx.beginPath();
      ctx.roundRect(32, 32, width - 64, 136, 24);
      ctx.fill();

      ctx.fillStyle = '#E7EFC7';
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('COFFEE DAY.', 58, 84);

      ctx.fillStyle = '#AEC8A4';
      ctx.font = '14px system-ui, -apple-system, sans-serif';
      ctx.fillText('Jl. Sultan Hasanuddin No.9, Kota Binjai', 58, 112);
      ctx.fillText(
        `Resi #${order.id.slice(0, 8).toUpperCase()}  •  Meja #${order.table_number}`,
        58,
        138
      );

      const bodyTop = 188;
      const bodyHeight = height - bodyTop - 36;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(32, bodyTop, width - 64, bodyHeight, 24);
      ctx.fill();

      let y = bodyTop + 44;
      ctx.fillStyle = '#3B3B1A';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Pemesan: ${order.customer_name}`, 58, y);

      ctx.fillStyle = '#8A784E';
      ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(order.payment_method, width - 58, y);
      ctx.textAlign = 'left';

      y += 22;
      ctx.strokeStyle = '#E7EFC7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(58, y);
      ctx.lineTo(width - 58, y);
      ctx.stroke();

      y += 34;
      order.items.forEach((item) => {
        ctx.fillStyle = '#3B3B1A';
        ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${item.quantity}x  ${item.name}`, 58, y);

        ctx.textAlign = 'right';
        ctx.fillText(
          `Rp ${formatPrice(item.price * item.quantity)}`,
          width - 58,
          y
        );
        ctx.textAlign = 'left';
        y += itemHeight;
      });

      if (orderNote) {
        y += 4;
        ctx.fillStyle = '#8A784E';
        ctx.font = 'italic 14px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Catatan: ${orderNote.slice(0, 58)}`, 58, y);
        y += 34;
      }

      ctx.strokeStyle = '#E7EFC7';
      ctx.beginPath();
      ctx.moveTo(58, y);
      ctx.lineTo(width - 58, y);
      ctx.stroke();

      y += 40;
      ctx.fillStyle = '#3B3B1A';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('Total Pembayaran', 58, y);

      ctx.textAlign = 'right';
      ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Rp ${formatPrice(order.total_price)}`, width - 58, y);
      ctx.textAlign = 'left';

      y += 42;
      ctx.fillStyle = '#8A784E';
      ctx.font = '13px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Dicetak: ${new Date().toLocaleString('id-ID')}  •  Terima kasih!`,
        58,
        y
      );

      const link = document.createElement('a');
      link.download = `Resi-CoffeeDay-${order.id.slice(0, 6)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloadingReceipt(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;

    setSubmittingReview(true);
    const trimmedFeedback = feedbackText.trim();

    try {
      await supabase.from('menu_reviews').insert([
        {
          order_id: order?.id ?? null,
          table_number: order?.table_number ?? null,
          rating,
          feedback: trimmedFeedback || null,
        },
      ]);
    } catch {
      // tetap simpan secara lokal jika tabel belum dibuat
    }

    try {
      localStorage.setItem(
        `order-review-${orderId}`,
        JSON.stringify({ rating, feedback: trimmedFeedback })
      );
    } catch {
      // ignore storage errors
    }

    setReviewSubmitted(true);
    setSubmittingReview(false);
  };

  if (loading) {
    return (
      <main className="min-h-[100dvh] bg-[#F6F9EC] flex items-center justify-center p-6">
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
          className="flex items-center gap-2 text-[#3B3B1A] text-xs font-bold tracking-tight"
        >
          <Clock className="w-4 h-4 text-[#8A784E]" />
          <span>Memuat pesanan...</span>
        </motion.div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="min-h-[100dvh] bg-[#F6F9EC] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-bold text-[#3B3B1A] text-sm mb-3">
          Pesanan tidak ditemukan
        </p>
        <Link
          href="/"
          className="bg-[#3B3B1A] text-[#E7EFC7] text-xs font-bold px-4 py-2.5 rounded-xl"
        >
          Kembali ke Menu
        </Link>
      </main>
    );
  }

  const statusStr = String(order.status);
  const currentStepIndex =
    statusStr === 'paid' ? 0 : statusStr === 'ready' ? 2 : 1;
  const trackFillPercent = (currentStepIndex / (STEPS.length - 1)) * 100;
  const activeStarValue = hoverRating || rating;

  return (
    <main className="min-h-[100dvh] bg-[#F6F9EC] pb-28">
      <header className="sticky top-0 z-30 bg-[#F6F9EC]/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto h-14 px-4 flex items-center justify-between">
          <Link
            href={`/?meja=${order.table_number}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold tracking-tight text-[#3B3B1A] bg-white px-3.5 py-1.5 rounded-full hover:bg-[#E7EFC7] transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Katalog</span>
          </Link>
          <div className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3.5 py-1 rounded-full">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A784E]">
              Meja
            </span>
            <span className="text-xs font-black tabular-nums tracking-tight">
              {order.table_number}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 space-y-4">
        {/* Progress Bar dengan Badge Diterima, Dimasak, dan Selesai langsung di Jalur Bar */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="bg-[#3B3B1A] text-white rounded-[28px] p-5 sm:p-6 shadow-xl shadow-[#3B3B1A]/15 space-y-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#AEC8A4] animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#AEC8A4]">
                  Status Pesanan
                </span>
              </div>
              <h1 className="font-black text-xl sm:text-[22px] tracking-[-0.025em] leading-tight mt-1">
                {STEPS[currentStepIndex].headline}
              </h1>
              <p className="text-xs text-[#E7EFC7]/75 mt-1 leading-relaxed">
                {STEPS[currentStepIndex].subline}
              </p>
            </div>

            <span className="text-[11px] font-mono font-semibold bg-white/10 text-[#E7EFC7] px-2.5 py-1 rounded-lg tracking-wider shrink-0">
              #{order.id.slice(0, 6).toUpperCase()}
            </span>
          </div>

          {/* Rel Progress Bar + 3 Badge Terpasang Langsung di Tengah Rel */}
          <div className="relative pt-1 pb-0.5">
            {/* Base Track tepat di garis tengah lingkaran badge (top-[26px]) */}
            <div
              aria-hidden="true"
              className="absolute left-[16.66%] right-[16.66%] top-[26px] h-[3px] bg-white/15 rounded-full overflow-hidden"
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${trackFillPercent}%` }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-gradient-to-r from-[#AEC8A4] to-[#E7EFC7] rounded-full"
              />
            </div>

            {/* 3 Badge Node di atas rel */}
            <div className="relative z-10 grid grid-cols-3">
              {STEPS.map((step, idx) => {
                const { Icon } = step;
                const isDone = idx < currentStepIndex;
                const isCurrent = idx === currentStepIndex;

                return (
                  <div
                    key={step.key}
                    className="flex flex-col items-center text-center"
                  >
                    <motion.div
                      animate={
                        isCurrent
                          ? { scale: [1, 1.07, 1] }
                          : { scale: 1 }
                      }
                      transition={
                        isCurrent
                          ? { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                          : { duration: 0.2 }
                      }
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                        isCurrent
                          ? 'bg-[#E7EFC7] text-[#3B3B1A] ring-4 ring-[#AEC8A4]/30 shadow-lg shadow-black/25'
                          : isDone
                          ? 'bg-[#AEC8A4] text-[#3B3B1A] shadow-sm'
                          : 'bg-[#4B4B24] text-[#E7EFC7]/40 border border-white/10'
                      }`}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </motion.div>

                    <span
                      className={`mt-2.5 text-[11px] tracking-[-0.01em] transition-colors ${
                        isCurrent
                          ? 'font-black text-[#E7EFC7]'
                          : isDone
                          ? 'font-bold text-[#AEC8A4]'
                          : 'font-semibold text-white/40'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* Struk Digital Bergaya Editorial Ticket */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[26px] p-5 shadow-xs space-y-4 border border-[#E7EFC7]"
        >
          <div className="flex items-center justify-between border-b border-dashed border-[#AEC8A4]/50 pb-3.5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A784E] block">
                Pemesan
              </span>
              <h2 className="font-black text-[#3B3B1A] text-base tracking-[-0.02em] mt-0.5">
                {order.customer_name}
              </h2>
            </div>
            <span className="text-[11px] font-extrabold bg-[#F6F9EC] text-[#3B3B1A] border border-[#E7EFC7] px-3 py-1 rounded-full tracking-tight">
              {order.payment_method}
            </span>
          </div>

          <div className="space-y-2.5">
            {order.items.map((item, idx) => (
              <motion.div
                key={`${item.id}-${idx}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.12 + idx * 0.04 }}
                className="flex items-baseline justify-between gap-3 text-xs sm:text-sm"
              >
                <span className="text-[#3B3B1A] leading-snug">
                  <span className="inline-block min-w-[24px] font-black text-[#8A784E] tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="font-semibold tracking-[-0.01em]">
                    {item.name}
                  </span>
                </span>
                <span className="font-bold text-[#3B3B1A] tabular-nums shrink-0">
                  Rp {formatPrice(item.price * item.quantity)}
                </span>
              </motion.div>
            ))}
          </div>

          {orderNote && (
            <div className="bg-[#F6F9EC] rounded-2xl px-3.5 py-2.5 text-xs text-[#3B3B1A]">
              <span className="font-extrabold text-[#8A784E] uppercase tracking-wider text-[10px] mr-1.5">
                Catatan
              </span>
              <span className="font-medium">{orderNote}</span>
            </div>
          )}

          <div className="pt-3.5 border-t border-dashed border-[#AEC8A4]/50 flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B3B1A]/60">
              Total Bayar
            </span>
            <span className="font-black text-[#3B3B1A] text-lg sm:text-xl tabular-nums tracking-[-0.025em]">
              Rp {formatPrice(order.total_price)}
            </span>
          </div>
        </motion.section>

        {/* Form Masukan & Rate Bintang */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[26px] p-5 shadow-xs space-y-4 border border-[#E7EFC7]"
        >
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A784E] block">
              Ulasan Pengalaman
            </span>
            <h2 className="font-black text-[#3B3B1A] text-base tracking-[-0.02em] mt-0.5">
              Nilai Sajian Coffee Day
            </h2>
          </div>

          <form onSubmit={handleReviewSubmit} className="space-y-3.5">
            <div className="bg-[#F6F9EC] rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1.5">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const active = starValue <= activeStarValue;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => {
                        setRating(starValue);
                        setReviewSubmitted(false);
                      }}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Beri ${starValue} bintang`}
                      className="p-1 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          active
                            ? 'text-[#8A784E] fill-[#8A784E]'
                            : 'text-[#3B3B1A]/20'
                        }`}
                        strokeWidth={1.8}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-extrabold text-[#3B3B1A] tabular-nums tracking-tight">
                {rating}.0 / 5.0 Bintang
              </span>
            </div>

            <textarea
              rows={3}
              placeholder="Ceritakan rasa kopi, makanan, atau saran buat kami..."
              value={feedbackText}
              onChange={(e) => {
                setFeedbackText(e.target.value);
                setReviewSubmitted(false);
              }}
              className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F6F9EC] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40 text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 resize-none"
            />

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={submittingReview}
              className="w-full bg-[#E7EFC7] hover:bg-[#DCE7B2] disabled:opacity-60 text-[#3B3B1A] font-extrabold text-xs sm:text-sm py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer tracking-tight"
            >
              <Send className="w-3.5 h-3.5 text-[#8A784E]" strokeWidth={2.1} />
              <span>
                {submittingReview
                  ? 'Mengirim Ulasan...'
                  : reviewSubmitted
                  ? 'Perbarui Ulasan'
                  : 'Kirim Ulasan'}
              </span>
            </motion.button>

            {reviewSubmitted && (
              <p className="text-center text-xs font-bold text-[#3B3B1A] bg-[#F6F9EC] py-2 px-3 rounded-xl">
                Terima kasih atas {rating} bintang dan masukannya!
              </p>
            )}
          </form>
        </motion.section>
      </div>

      {/* Sticky Floating Bottom Action Bar: Download Resi & Pesan Lagi */}
      <div className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none">
        <div className="max-w-lg mx-auto pointer-events-auto bg-[#F6F9EC]/90 backdrop-blur-xl border border-[#3B3B1A]/12 rounded-[22px] p-1.5 shadow-[0_14px_34px_-8px_rgba(59,59,26,0.3)] grid grid-cols-2 gap-1.5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleDownloadReceipt}
            disabled={downloadingReceipt}
            className="h-12 bg-white hover:bg-[#E7EFC7] text-[#3B3B1A] font-extrabold text-xs sm:text-[13px] tracking-[-0.015em] px-3.5 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <IconReceiptDownload className="w-4 h-4 text-[#8A784E] shrink-0" />
            <span>{downloadingReceipt ? 'Menyimpan...' : 'Download Resi'}</span>
          </motion.button>

          <Link
            href={`/?meja=${order.table_number}`}
            className="h-12 bg-[#3B3B1A] hover:bg-[#2A2A12] text-[#E7EFC7] font-extrabold text-xs sm:text-[13px] tracking-[-0.015em] px-3.5 rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <IconReorderCup className="w-4 h-4 text-[#AEC8A4] shrink-0" />
            <span>Pesan Lagi</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[100dvh] bg-[#F6F9EC] flex items-center justify-center p-6">
          <div className="flex items-center gap-2 text-[#3B3B1A] text-xs font-bold">
            <Clock className="w-4 h-4 text-[#8A784E]" />
            <span>Memuat pesanan...</span>
          </div>
        </main>
      }
    >
      <OrderStatusContent />
    </Suspense>
  );
}