'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChefHat,
  UtensilsCrossed,
  Clock,
  ArrowLeft,
  Receipt,
  Sparkles,
  Star,
  Send,
  MessageSquareHeart,
  Download,
  RotateCcw,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';

const STEPS = [
  {
    key: 'paid',
    label: 'Dibayar',
    desc: 'Pesanan masuk ke kasir',
    icon: CheckCircle2,
  },
  {
    key: 'preparing',
    label: 'Disiapkan',
    desc: 'Barista & dapur meracik',
    icon: ChefHat,
  },
  {
    key: 'ready',
    label: 'Siap Diantar',
    desc: 'Segera tiba di mejamu',
    icon: UtensilsCrossed,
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

      // Background
      ctx.fillStyle = '#F6F9EC';
      ctx.fillRect(0, 0, width, height);

      // Header Card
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

      // Body Card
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
          className="flex items-center gap-2 text-[#3B3B1A] text-xs font-bold"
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
  const barProgressPercent =
    currentStepIndex === 0 ? 33.3 : currentStepIndex === 1 ? 66.6 : 100;
  const activeStarValue = hoverRating || rating;

  return (
    <main className="min-h-[100dvh] bg-[#F6F9EC] pb-12">
      <header className="sticky top-0 z-30 bg-[#F6F9EC]/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto h-14 px-4 flex items-center justify-between">
          <Link
            href={`/?meja=${order.table_number}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B3B1A] bg-white px-3 py-1.5 rounded-full hover:bg-[#E7EFC7] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </Link>
          <span className="text-xs font-extrabold text-[#3B3B1A] bg-[#E7EFC7] px-3 py-1 rounded-full tabular-nums">
            Meja #{order.table_number}
          </span>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 space-y-4">
        {/* Progress Bar 3 Step seperti sebelumnya */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="bg-[#3B3B1A] text-white rounded-[28px] p-5 shadow-lg shadow-[#3B3B1A]/15 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#AEC8A4]">
                <Sparkles className="w-3 h-3" />
                Live Order Progress
              </span>
              <h1 className="font-extrabold text-lg tracking-tight mt-0.5">
                {currentStepIndex === 0 && 'Pesanan Diterima'}
                {currentStepIndex === 1 && 'Sedang Disiapkan'}
                {currentStepIndex === 2 && 'Siap Diantar ke Meja'}
              </h1>
              <p className="text-xs text-[#E7EFC7]/75 mt-0.5">
                {STEPS[currentStepIndex].desc}
              </p>
            </div>
            <span className="text-[11px] font-mono bg-white/10 text-[#E7EFC7] px-2.5 py-1 rounded-lg shrink-0">
              #{order.id.slice(0, 6)}
            </span>
          </div>

          {/* Horizontal Progress Bar Track */}
          <div className="space-y-1.5">
            <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden p-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${barProgressPercent}%` }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-[#AEC8A4] to-[#E7EFC7]"
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-bold text-[#E7EFC7]/70 tabular-nums">
              <span>Tahap {currentStepIndex + 1} dari 3</span>
              <span>{Math.round(barProgressPercent)}%</span>
            </div>
          </div>

          {/* 3 Step Indicators */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const done = idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <div
                  key={step.key}
                  className={`rounded-2xl p-2.5 flex flex-col items-center text-center gap-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#E7EFC7] text-[#3B3B1A] shadow-md shadow-black/20'
                      : done
                      ? 'bg-white/12 text-white'
                      : 'bg-white/5 text-white/40'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isCurrent
                        ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                        : done
                        ? 'bg-[#AEC8A4]/25 text-[#E7EFC7]'
                        : 'bg-white/5 text-white/35'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2} />
                  </div>
                  <span className="text-[11px] font-extrabold leading-tight">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Ringkasan Struk */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[26px] p-5 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between border-b border-[#F6F9EC] pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#8A784E]" strokeWidth={1.9} />
              <h2 className="font-extrabold text-[#3B3B1A] text-sm">
                {order.customer_name}
              </h2>
            </div>
            <span className="text-[11px] font-bold bg-[#F6F9EC] text-[#3B3B1A] px-2.5 py-1 rounded-full">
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
                className="flex items-center justify-between text-xs sm:text-sm"
              >
                <span className="text-[#3B3B1A]">
                  <strong className="font-extrabold">{item.quantity}x</strong> {item.name}
                </span>
                <span className="font-bold text-[#3B3B1A] tabular-nums">
                  Rp {formatPrice(item.price * item.quantity)}
                </span>
              </motion.div>
            ))}
          </div>

          {orderNote && (
            <div className="bg-[#F6F9EC] rounded-2xl px-3.5 py-2.5 text-xs text-[#3B3B1A]">
              <span className="font-bold text-[#8A784E]">Catatan: </span>
              <span>{orderNote}</span>
            </div>
          )}

          <div className="pt-3 border-t border-[#F6F9EC] flex items-center justify-between">
            <span className="text-xs font-medium text-[#3B3B1A]/65">Total</span>
            <span className="font-extrabold text-[#3B3B1A] text-base sm:text-lg tabular-nums">
              Rp {formatPrice(order.total_price)}
            </span>
          </div>
        </motion.section>

        {/* 2 Tombol Utama: Download Resi & Pesan Lagi */}
        <div className="grid grid-cols-2 gap-3">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleDownloadReceipt}
            disabled={downloadingReceipt}
            className="bg-white hover:bg-[#E7EFC7] text-[#3B3B1A] border border-[#E7EFC7] font-extrabold text-xs sm:text-sm py-3.5 px-4 rounded-2xl shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#8A784E]" strokeWidth={2.1} />
            <span>{downloadingReceipt ? 'Menyimpan...' : 'Download Resi'}</span>
          </motion.button>

          <Link
            href={`/?meja=${order.table_number}`}
            className="bg-[#3B3B1A] hover:bg-[#2A2A12] text-[#E7EFC7] font-extrabold text-xs sm:text-sm py-3.5 px-4 rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2.1} />
            <span>Pesan Lagi</span>
          </Link>
        </div>

        {/* Form Masukan & Rate Bintang */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[26px] p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="w-4 h-4 text-[#8A784E]" strokeWidth={1.9} />
            <div>
              <h2 className="font-extrabold text-[#3B3B1A] text-sm">
                Rating & Masukan untuk Coffee Day
              </h2>
              <p className="text-[11px] text-[#3B3B1A]/60">
                Bantu kami makin baik di kunjungan berikutnya.
              </p>
            </div>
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
                            : 'text-[#3B3B1A]/25'
                        }`}
                        strokeWidth={1.8}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-extrabold text-[#3B3B1A] tabular-nums">
                {rating} / 5 Bintang
              </span>
            </div>

            <textarea
              rows={3}
              placeholder="Tulis masukan, saran menu, atau pengalaman kamu di Coffee Day..."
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
              className="w-full bg-[#3B3B1A] hover:bg-[#2A2A12] disabled:bg-[#AEC8A4] text-[#E7EFC7] font-bold text-xs sm:text-sm py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
              <span>
                {submittingReview
                  ? 'Mengirim Masukan...'
                  : reviewSubmitted
                  ? 'Perbarui Rating & Masukan'
                  : 'Kirim Rating & Masukan'}
              </span>
            </motion.button>

            {reviewSubmitted && (
              <p className="text-center text-xs font-bold text-[#3B3B1A] bg-[#E7EFC7] py-2 px-3 rounded-xl">
                Terima kasih atas {rating} bintang dan masukannya!
              </p>
            )}
          </form>
        </motion.section>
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