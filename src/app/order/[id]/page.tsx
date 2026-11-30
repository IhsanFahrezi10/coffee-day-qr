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

function OrderTrackingSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-[#E5ECD2] sm:py-5 sm:px-4 flex justify-center">
      <main className="w-full max-w-[430px] min-h-[100dvh] sm:min-h-[852px] bg-[#F6F9EC] sm:rounded-[46px] sm:border-[9px] sm:border-[#242410] p-4 space-y-3.5">
        <div className="h-12 bg-white rounded-2xl animate-pulse" />
        <div className="h-24 bg-white rounded-3xl animate-pulse" />
        <div className="h-56 bg-white rounded-3xl animate-pulse" />
      </main>
    </div>
  );
}

function OrderTrackingContent() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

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
        setOrder(data as Order);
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
          setOrder(payload.new as Order);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  if (loading) {
    return <OrderTrackingSkeleton />;
  }

  if (!order) {
    return (
      <div className="min-h-[100dvh] bg-[#E5ECD2] sm:py-5 sm:px-4 flex justify-center">
        <main className="w-full max-w-[430px] min-h-[100dvh] sm:min-h-[852px] bg-[#F6F9EC] sm:rounded-[46px] sm:border-[9px] sm:border-[#242410] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 text-center w-full">
            <p className="font-bold text-[#3B3B1A] text-sm">Pesanan tidak ditemukan</p>
            <button
              onClick={() => router.push('/')}
              className="mt-4 bg-[#3B3B1A] text-[#E7EFC7] text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              Kembali ke Menu
            </button>
          </div>
        </main>
      </div>
    );
  }

  const shortOrderId = `#${order.id.slice(0, 6).toUpperCase()}`;

  return (
    <div className="min-h-[100dvh] bg-[#E5ECD2] sm:py-5 sm:px-4 flex justify-center">
      <main className="w-full max-w-[430px] min-h-[100dvh] sm:min-h-[852px] bg-[#F6F9EC] sm:rounded-[46px] sm:border-[9px] sm:border-[#242410] sm:shadow-[0_24px_65px_-15px_rgba(59,59,26,0.35)] flex flex-col relative overflow-x-clip pb-10">
        {/* Dynamic Island Accent (Desktop Preview) */}
        <div className="hidden sm:flex justify-center pt-2.5 pb-0.5 bg-[#F6F9EC]">
          <div className="w-26 h-6 bg-[#1C1C0D] rounded-full flex items-center justify-end px-2.5">
            <span className="w-2 h-2 rounded-full bg-[#3B3B1A] ring-1 ring-[#8A784E]/40" />
          </div>
        </div>

        <header className="sticky top-0 z-30 bg-[#F6F9EC]/85 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => router.push(`/?meja=${order.table_number}`)}
            className="flex items-center gap-1.5 text-xs font-bold text-[#3B3B1A] hover:text-[#8A784E] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Coffee Day.</span>
          </motion.button>

          <div
            title={`Nomor Meja ${order.table_number}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] text-[#3B3B1A] px-3 py-1.5 rounded-full"
          >
            <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums">
              {order.table_number}
            </span>
          </div>
        </header>

        <div className="p-4 space-y-3.5 flex-1">
          {/* Progress Bar Minimalis */}
          <OrderProgressBar status={order.status} />

          {/* Kartu Struk Digital */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="bg-white rounded-3xl p-5 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-dashed border-[#AEC8A4]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#E7EFC7] text-[#3B3B1A] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#3B3B1A]">
                    {order.customer_name}
                  </p>
                  <p className="text-[11px] text-[#8A784E] font-medium">
                    {order.payment_method} • Meja {order.table_number}
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#3B3B1A] bg-[#F6F9EC] px-2.5 py-1 rounded-lg tabular-nums">
                {shortOrderId}
              </span>
            </div>

            <div className="space-y-2.5">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-between text-xs"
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

            <div className="pt-3.5 border-t border-dashed border-[#AEC8A4] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8A784E]">
                Total Pembayaran
              </span>
              <span className="text-base font-extrabold text-[#3B3B1A] tabular-nums">
                Rp {formatPrice(order.total_price)}
              </span>
            </div>
          </motion.section>

          {/* Tombol Cetak Resi PDF & Pesan Lagi */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => downloadReceiptPdf(order)}
              className="bg-[#3B3B1A] hover:bg-[#2B2B12] text-[#E7EFC7] font-bold text-xs py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Cetak Resi (PDF)</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => router.push(`/?meja=${order.table_number}`)}
              className="bg-white hover:bg-[#E7EFC7] text-[#3B3B1A] font-bold text-xs py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Coffee className="w-4 h-4 text-[#8A784E]" />
              <span>Pesan Lagi</span>
            </motion.button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingContent />
    </Suspense>
  );
}