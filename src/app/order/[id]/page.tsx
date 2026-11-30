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
import BrandLogo from '@/components/ui/BrandLogo';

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

function ReceiptSawtoothEdge({ flip = false }: { flip?: boolean }) {
  const teeth = Array.from({ length: 24 });
  return (
    <svg
      viewBox="0 0 480 12"
      preserveAspectRatio="none"
      className={`w-full h-3 block text-white ${flip ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d={
          'M0,12 ' +
          teeth
            .map((_, i) => `L${i * 20 + 10},0 L${(i + 1) * 20},12`)
            .join(' ') +
          ' Z'
        }
      />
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

  const formatOrderTime = (isoDate?: string) => {
    const date = isoDate ? new Date(isoDate) : new Date();
    return date.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDownloadReceipt = () => {
    if (!order) return;
    setDownloadingReceipt(true);

    try {
      const width = 560;
      const itemRowHeight = 56;
      const noteHeight = orderNote ? 52 : 0;
      const height = 560 + order.items.length * itemRowHeight + noteHeight;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const padX = 44;
      const paperX = 24;
      const paperW = width - paperX * 2;
      const paperTop = 28;
      const paperBottom = height - 28;
      const toothW = 16;
      const toothH = 8;

      // Outer background
      ctx.fillStyle = '#F6F9EC';
      ctx.fillRect(0, 0, width, height);

      // Thermal receipt paper with serrated top & bottom edges
      ctx.save();
      ctx.shadowColor = 'rgba(59, 59, 26, 0.14)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(paperX, paperTop + toothH);

      for (let x = paperX; x < paperX + paperW; x += toothW) {
        const nextX = Math.min(x + toothW, paperX + paperW);
        const midX = (x + nextX) / 2;
        ctx.lineTo(midX, paperTop);
        ctx.lineTo(nextX, paperTop + toothH);
      }

      ctx.lineTo(paperX + paperW, paperBottom - toothH);

      for (let x = paperX + paperW; x > paperX; x -= toothW) {
        const prevX = Math.max(x - toothW, paperX);
        const midX = (x + prevX) / 2;
        ctx.lineTo(midX, paperBottom);
        ctx.lineTo(prevX, paperBottom - toothH);
      }

      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const drawDashedLine = (yPos: number) => {
        ctx.save();
        ctx.strokeStyle = '#C9D3B8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(padX, yPos);
        ctx.lineTo(width - padX, yPos);
        ctx.stroke();
        ctx.restore();
      };

      // Logo (use rendered BrandLogo img if available, otherwise draw emblem)
      const logoCenterX = width / 2;
      const logoTopY = 54;
      const renderedLogoImg = document.querySelector(
        '#receipt-brand-logo img'
      ) as HTMLImageElement | null;

      if (
        renderedLogoImg &&
        renderedLogoImg.complete &&
        renderedLogoImg.naturalWidth > 0
      ) {
        ctx.drawImage(renderedLogoImg, logoCenterX - 28, logoTopY, 56, 56);
      } else {
        ctx.fillStyle = '#3B3B1A';
        ctx.beginPath();
        ctx.arc(logoCenterX, logoTopY + 28, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#E7EFC7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(logoCenterX - 11, logoTopY + 20, 20, 15, 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(logoCenterX + 11, logoTopY + 27, 4, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }

      // Cafe Name & Address
      let y = 136;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3B3B1A';
      ctx.font = '900 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('COFFEE DAY.', logoCenterX, y);

      y += 22;
      ctx.fillStyle = '#6B6B47';
      ctx.font = '500 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('Jl. Sultan Hasanuddin No.9, Kec. Binjai Kota', logoCenterX, y);

      y += 17;
      ctx.fillText('Kota Binjai, Sumatera Utara 20741', logoCenterX, y);

      y += 22;
      drawDashedLine(y);

      // Receipt Metadata
      const orderCode = `#${order.id.slice(0, 8).toUpperCase()}`;
      const metaRows: [string, string][] = [
        ['Kode Pesanan', orderCode],
        ['Nomor Meja', `Meja #${order.table_number}`],
        ['Nama Pemesan', order.customer_name],
        ['Waktu', formatOrderTime(order.created_at)],
        ['Pembayaran', order.payment_method],
      ];

      y += 24;
      metaRows.forEach(([label, val]) => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6B6B47';
        ctx.font = '600 13px system-ui, -apple-system, sans-serif';
        ctx.fillText(label, padX, y);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#3B3B1A';
        ctx.font =
          label === 'Kode Pesanan'
            ? 'bold 13px ui-monospace, SFMono-Regular, monospace'
            : 'bold 13px system-ui, -apple-system, sans-serif';
        ctx.fillText(val, width - padX, y);
        y += 24;
      });

      y += 4;
      drawDashedLine(y);

      // Items Header
      y += 22;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8A784E';
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.fillText('RINCIAN PESANAN', padX, y);

      ctx.textAlign = 'right';
      ctx.fillText('SUBTOTAL', width - padX, y);

      y += 26;
      order.items.forEach((item) => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#3B3B1A';
        ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
        const displayName =
          item.name.length > 30 ? `${item.name.slice(0, 29)}…` : item.name;
        ctx.fillText(displayName, padX, y);

        ctx.textAlign = 'right';
        ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          `Rp ${formatPrice(item.price * item.quantity)}`,
          width - padX,
          y
        );

        y += 19;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6B6B47';
        ctx.font = '500 12px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          `${item.quantity} x Rp ${formatPrice(item.price)}`,
          padX,
          y
        );

        y += 33;
      });

      if (orderNote) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#8A784E';
        ctx.font = 'italic 12px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Catatan: ${orderNote.slice(0, 56)}`, padX, y);
        y += 28;
      }

      drawDashedLine(y);

      // Total Section
      const totalQty = order.items.reduce((acc, it) => acc + it.quantity, 0);
      y += 26;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B6B47';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Total Item (${totalQty} item)`, padX, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#3B3B1A';
      ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Rp ${formatPrice(order.total_price)}`, width - padX, y);

      y += 30;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#3B3B1A';
      ctx.font = '900 17px system-ui, -apple-system, sans-serif';
      ctx.fillText('TOTAL BAYAR', padX, y);

      ctx.textAlign = 'right';
      ctx.font = '900 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Rp ${formatPrice(order.total_price)}`, width - padX, y);

      y += 24;
      drawDashedLine(y);

      // Barcode lines + Thank You Greeting
      y += 22;
      const barcodePattern = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 2, 1, 2, 3, 1, 2];
      const totalBarW = barcodePattern.reduce((a, b) => a + b + 2, 0);
      let barX = (width - totalBarW) / 2;
      ctx.fillStyle = '#3B3B1A';
      barcodePattern.forEach((w) => {
        ctx.fillRect(barX, y, w, 24);
        barX += w + 2;
      });

      y += 46;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3B3B1A';
      ctx.font = '800 14px system-ui, -apple-system, sans-serif';
      ctx.fillText('Terima kasih, datang kembali!', logoCenterX, y);

      y += 18;
      ctx.fillStyle = '#8A784E';
      ctx.font = '500 11px system-ui, -apple-system, sans-serif';
      ctx.fillText('Simpan resi ini sebagai bukti pesanan Anda', logoCenterX, y);

      const link = document.createElement('a');
      link.download = `Struk-CoffeeDay-${order.id.slice(0, 6).toUpperCase()}.png`;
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
  const orderCode = `#${order.id.slice(0, 8).toUpperCase()}`;
  const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);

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

      <div className="max-w-lg mx-auto px-4 space-y-5">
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
              {orderCode}
            </span>
          </div>

          <div className="relative pt-1 pb-0.5">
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

        {/* Layout Struk Belanja (Thermal Receipt) */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="drop-shadow-[0_10px_24px_rgba(59,59,26,0.09)]"
        >
          {/* Gerigi Kertas Struk Atas */}
          <ReceiptSawtoothEdge />

          <div className="bg-white px-5 sm:px-6 py-5 space-y-4">
            {/* Header Struk: Logo & Nama Cafe */}
            <div className="flex flex-col items-center text-center space-y-1.5">
              <div
                id="receipt-brand-logo"
                className="w-12 h-12 rounded-2xl bg-[#F6F9EC] border border-[#E7EFC7] flex items-center justify-center p-1.5"
              >
                <BrandLogo className="w-9 h-9 object-contain" />
              </div>
              <div className="pt-0.5">
                <h2 className="font-black text-[#3B3B1A] text-lg tracking-[-0.025em] leading-none">
                  COFFEE DAY<span className="text-[#8A784E]">.</span>
                </h2>
                <p className="text-[11px] text-[#3B3B1A]/65 mt-1 leading-snug max-w-[260px] mx-auto">
                  Jl. Sultan Hasanuddin No.9, Kec. Binjai Kota, Kota Binjai, Sumatera Utara 20741
                </p>
              </div>
            </div>

            <div className="border-t border-dashed border-[#3B3B1A]/20" />

            {/* Metadata Struk: Kode Pesanan, Nomor Meja, Nama Pemesan, Waktu, Pembayaran */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3B3B1A]/60 font-medium">Kode Pesanan</span>
                <span className="font-mono font-extrabold text-[#3B3B1A] tracking-wider">
                  {orderCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3B3B1A]/60 font-medium">Nomor Meja</span>
                <span className="font-extrabold text-[#3B3B1A] tabular-nums">
                  Meja #{order.table_number}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3B3B1A]/60 font-medium">Nama Pemesan</span>
                <span className="font-extrabold text-[#3B3B1A] text-right">
                  {order.customer_name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3B3B1A]/60 font-medium">Waktu</span>
                <span className="font-semibold text-[#3B3B1A]/85 tabular-nums">
                  {formatOrderTime(order.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3B3B1A]/60 font-medium">Pembayaran</span>
                <span className="font-extrabold text-[#8A784E]">
                  {order.payment_method}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-[#3B3B1A]/20" />

            {/* Seluruh Pesanan */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8A784E]">
                <span>Item Pesanan</span>
                <span>Subtotal</span>
              </div>

              <div className="space-y-2.5">
                {order.items.map((item, idx) => (
                  <motion.div
                    key={`${item.id}-${idx}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + idx * 0.03 }}
                    className="flex items-start justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#3B3B1A] leading-snug tracking-[-0.01em]">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#3B3B1A]/60 tabular-nums mt-0.5">
                        {item.quantity} × Rp {formatPrice(item.price)}
                      </p>
                    </div>
                    <span className="font-extrabold text-[#3B3B1A] tabular-nums shrink-0">
                      Rp {formatPrice(item.price * item.quantity)}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>

            {orderNote && (
              <div className="bg-[#F6F9EC] rounded-xl px-3 py-2 text-xs text-[#3B3B1A]">
                <span className="font-extrabold text-[#8A784E] uppercase tracking-wider text-[10px] mr-1.5">
                  Catatan:
                </span>
                <span className="font-medium">{orderNote}</span>
              </div>
            )}

            <div className="border-t border-dashed border-[#3B3B1A]/20" />

            {/* Ringkasan Total Struk */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#3B3B1A]/65">
                <span>Total Item ({totalQty} item)</span>
                <span className="font-semibold tabular-nums">
                  Rp {formatPrice(order.total_price)}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-black text-xs uppercase tracking-[0.12em] text-[#3B3B1A]">
                  Total Bayar
                </span>
                <span className="font-black text-[#3B3B1A] text-lg sm:text-xl tabular-nums tracking-[-0.025em]">
                  Rp {formatPrice(order.total_price)}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-[#3B3B1A]/20" />

            {/* Barcode Struk & Sapaan Penutup */}
            <div className="pt-1 flex flex-col items-center text-center space-y-2">
              <div
                aria-hidden="true"
                className="flex items-center justify-center gap-[2px] h-6 opacity-80"
              >
                {[3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 2, 1, 2, 3, 1, 2].map(
                  (w, idx) => (
                    <span
                      key={idx}
                      style={{ width: `${w}px` }}
                      className="h-full bg-[#3B3B1A] rounded-[0.5px]"
                    />
                  )
                )}
              </div>

              <div className="space-y-0.5">
                <p className="font-black text-xs sm:text-sm text-[#3B3B1A] tracking-[-0.015em]">
                  Terima kasih, datang kembali!
                </p>
                <p className="text-[10px] font-medium text-[#8A784E]">
                  Simpan resi ini sebagai bukti pesanan kamu
                </p>
              </div>
            </div>
          </div>

          {/* Gerigi Kertas Struk Bawah */}
          <ReceiptSawtoothEdge flip />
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