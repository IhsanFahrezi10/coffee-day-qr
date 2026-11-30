'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Coffee,
  FileDown,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';
import OrderProgressBar from '@/components/order/OrderProgressBar';
import { downloadReceiptPdf } from '@/lib/generateReceiptPdf';
import BrandLogo from '@/components/ui/BrandLogo';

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

function OrderTrackingSkeleton() {
  return (
    <main className="h-[100dvh] bg-[#F6F9EC] p-4 overflow-hidden">
      <div className="max-w-lg mx-auto h-full flex flex-col gap-3.5">
        <div className="h-12 bg-white rounded-2xl animate-pulse shrink-0" />
        <div className="h-24 bg-white rounded-3xl animate-pulse shrink-0" />
        <div className="flex-1 bg-white rounded-3xl animate-pulse" />
        <div className="h-12 bg-white rounded-2xl animate-pulse shrink-0" />
      </div>
    </main>
  );
}

function OrderTrackingContent() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  useEffect(() => {
    if (!orderId) return;

    async function fetchOrder() {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (!error && data) {
        const fetched = data as Order;
        if (!fetched.notes) {
          try {
            const localNote = localStorage.getItem(`order-note-${orderId}`);
            if (localNote) fetched.notes = localNote;
          } catch {
            // ignore storage errors
          }
        }
        setOrder(fetched);
      }
      setLoading(false);
    }

    fetchOrder();

    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder((prev) => ({
            ...(payload.new as Order),
            notes: (payload.new as Order).notes ?? prev?.notes,
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  const handleDownloadPdf = async (currentOrder: Order) => {
    setDownloading(true);
    try {
      await downloadReceiptPdf(currentOrder);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <OrderTrackingSkeleton />;
  }

  if (!order) {
    return (
      <main className="h-[100dvh] bg-[#F6F9EC] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 text-center max-w-sm w-full">
          <p className="font-bold text-[#3B3B1A] text-sm">Pesanan tidak ditemukan</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 bg-[#3B3B1A] text-[#E7EFC7] text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            Kembali ke Menu
          </button>
        </div>
      </main>
    );
  }

  const shortOrderId = `#${order.id.slice(0, 6).toUpperCase()}`;

  return (
    <main className="h-[100dvh] bg-[#F6F9EC] overflow-hidden flex flex-col">
      <div className="max-w-lg w-full mx-auto h-full flex flex-col">
        <div className="shrink-0 bg-[#F6F9EC] z-30">
          <header className="px-4 py-3 flex items-center justify-between">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => router.push(`/?meja=${order.table_number}`)}
              className="flex items-center gap-2 text-xs font-bold text-[#3B3B1A] hover:text-[#8A784E] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              <BrandLogo className="w-6 h-6 object-contain" />
              <span>Coffee Day.</span>
            </motion.button>

            <div
              title={`Nomor Meja ${order.table_number}`}
              className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3.5 py-1.5 rounded-full"
            >
              <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
              <span className="text-xs font-extrabold tabular-nums">
                {order.table_number}
              </span>
            </div>
          </header>

          <div className="px-4 pb-3">
            <OrderProgressBar status={order.status} />
          </div>
        </div>

        <div className="flex-1 min-h-0 px-4 flex flex-col">
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="flex-1 min-h-0 bg-white rounded-3xl p-5 shadow-2xs flex flex-col"
          >
            <div className="shrink-0 pb-3.5 border-b border-dashed border-[#AEC8A4] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[14px] bg-[#E7EFC7] text-[#3B3B1A] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-[#3B3B1A] truncate">
                      {order.customer_name}
                    </p>
                    <p className="text-[11px] text-[#8A784E] font-medium truncate">
                      {order.payment_method} • Meja {order.table_number}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#3B3B1A] bg-[#F6F9EC] px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                  {shortOrderId}
                </span>
              </div>

              {order.notes && (
                <div className="bg-[#F6F9EC] rounded-xl px-3 py-2 text-[11px] text-[#3B3B1A]/85">
                  <span className="font-bold text-[#8A784E]">Catatan: </span>
                  <span>{order.notes}</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto py-3 pr-1 space-y-2.5">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-between text-xs sm:text-sm"
                >
                  <div className="min-w-0 pr-3">
                    <span className="font-extrabold text-[#8A784E] mr-2 tabular-nums">
                      {item.quantity}x
                    </span>
                    <span className="font-semibold text-[#3B3B1A]">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-bold text-[#3B3B1A] tabular-nums shrink-0">
                    Rp {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="shrink-0 pt-3.5 border-t border-dashed border-[#AEC8A4] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8A784E]">
                Total Pembayaran
              </span>
              <span className="text-base sm:text-lg font-extrabold text-[#3B3B1A] tabular-nums">
                Rp {formatPrice(order.total_price)}
              </span>
            </div>
          </motion.section>
        </div>

        <div className="shrink-0 bg-[#F6F9EC] px-4 pt-3 pb-4 z-30">
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => handleDownloadPdf(order)}
              disabled={downloading}
              className="bg-[#3B3B1A] hover:bg-[#2B2B12] disabled:opacity-70 text-[#E7EFC7] font-bold text-xs py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.9} />
              <span>{downloading ? 'Menyiapkan...' : 'Cetak Resi (PDF)'}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => router.push(`/?meja=${order.table_number}`)}
              className="bg-white hover:bg-[#E7EFC7] text-[#3B3B1A] font-bold text-xs py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Coffee className="w-4 h-4 text-[#8A784E]" strokeWidth={1.9} />
              <span>Pesan Lagi</span>
            </motion.button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingContent />
    </Suspense>
  );
}