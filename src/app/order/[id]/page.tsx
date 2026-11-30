'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Coffee } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';
import OrderProgressBar from '@/components/order/OrderProgressBar';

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
    <main className="min-h-screen bg-[#F6F9EC] p-4">
      <div className="max-w-md mx-auto space-y-3.5">
        <div className="h-12 bg-white rounded-2xl animate-pulse" />
        <div className="h-60 bg-white rounded-2xl animate-pulse" />
        <div className="h-40 bg-white rounded-2xl animate-pulse" />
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
      <main className="min-h-screen bg-[#F6F9EC] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 text-center max-w-sm w-full border border-[#AEC8A4]/50">
          <p className="font-bold text-[#3B3B1A] text-sm">Pesanan tidak ditemukan</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 bg-[#8A784E] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            Kembali ke Menu
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F6F9EC] pb-10">
      <div className="max-w-md mx-auto">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md px-4 py-2.5 border-b border-[#AEC8A4]/40 flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => router.push(`/?meja=${order.table_number}`)}
            className="flex items-center gap-1.5 text-xs font-bold text-[#3B3B1A] hover:text-[#8A784E] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Coffee Day</span>
          </motion.button>

          <div
            title={`Nomor Meja ${order.table_number}`}
            className="flex items-center gap-1.5 bg-[#E7EFC7] border border-[#AEC8A4] text-[#3B3B1A] px-3 py-1 rounded-full"
          >
            <CafeTableIcon className="w-4 h-4 text-[#8A784E]" />
            <span className="text-xs font-extrabold tabular-nums">
              {order.table_number}
            </span>
          </div>
        </header>

        <div className="p-3.5 sm:p-4 space-y-3.5">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="bg-[#E7EFC7] border border-[#AEC8A4] rounded-2xl p-3 flex items-center gap-3"
          >
            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.1 }}
              className="w-8 h-8 rounded-xl bg-[#3B3B1A] text-[#E7EFC7] flex items-center justify-center shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
            </motion.div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#3B3B1A] truncate">
                Lunas • {order.payment_method}
              </p>
              <p className="text-[11px] text-[#3B3B1A]/75 truncate">
                {order.customer_name} • #{order.id.slice(0, 6).toUpperCase()}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
          >
            <OrderProgressBar status={order.status} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="bg-white rounded-2xl p-4 shadow-2xs border border-[#AEC8A4]/50 space-y-2.5"
          >
            <h3 className="font-extrabold text-[#3B3B1A] text-xs uppercase tracking-wider">
              Rincian Pesanan
            </h3>

            <div className="divide-y divide-[#E7EFC7]">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-extrabold text-[#8A784E] mr-2 tabular-nums">
                      {item.quantity}x
                    </span>
                    <span className="font-semibold text-[#3B3B1A]">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-bold text-[#3B3B1A]/80 tabular-nums">
                    Rp {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2.5 border-t border-dashed border-[#AEC8A4] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#3B3B1A]/70">
                Total
              </span>
              <span className="text-sm font-extrabold text-[#3B3B1A] tabular-nums">
                Rp {formatPrice(order.total_price)}
              </span>
            </div>
          </motion.div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push(`/?meja=${order.table_number}`)}
            className="w-full bg-white hover:bg-[#E7EFC7] text-[#3B3B1A] border border-[#8A784E]/50 font-bold text-xs py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Coffee className="w-4 h-4 text-[#8A784E]" />
            <span>Pesan Lagi</span>
          </motion.button>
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