'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  ChefHat,
  UtensilsCrossed,
  Clock,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus } from '@/types';
import BrandLogo from '@/components/ui/BrandLogo';

const STATUS_OPTIONS: {
  key: OrderStatus;
  step: number;
  label: string;
  shortLabel: string;
  icon: typeof CheckCircle2;
}[] = [
  {
    key: 'paid',
    step: 1,
    label: '1. Dibayar',
    shortLabel: 'Dibayar',
    icon: CheckCircle2,
  },
  {
    key: 'preparing',
    step: 2,
    label: '2. Disiapkan',
    shortLabel: 'Disiapkan',
    icon: ChefHat,
  },
  {
    key: 'ready',
    step: 3,
    label: '3. Siap Diantar',
    shortLabel: 'Siap Diantar',
    icon: UtensilsCrossed,
  },
];

export default function CashierDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setOrders(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel('cashier-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleUpdateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: nextStatus })
        .eq('id', orderId);

      if (!error) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  const filteredOrders =
    filterStatus === 'all'
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  return (
    <main className="min-h-[100dvh] bg-[#F6F9EC] pb-12">
      <header className="sticky top-0 z-30 bg-[#F6F9EC]/90 backdrop-blur-md border-b border-[#E7EFC7]">
        <div className="max-w-3xl mx-auto h-15 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-7 h-7 object-contain" />
            <div>
              <h1 className="font-extrabold text-[#3B3B1A] text-sm sm:text-base tracking-tight leading-none">
                Dashboard Kasir & Dapur
              </h1>
              <p className="text-[10px] font-semibold text-[#8A784E] mt-0.5">
                Coffee Day • Binjai
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOrders}
              aria-label="Muat ulang pesanan"
              className="p-2 rounded-full bg-white text-[#3B3B1A] hover:bg-[#E7EFC7] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold bg-[#3B3B1A] text-[#E7EFC7] px-3 py-1.5 rounded-full"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Menu</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        {/* Filter Status 3 Step */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
              filterStatus === 'all'
                ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                : 'bg-white text-[#3B3B1A]/75 hover:bg-[#E7EFC7]'
            }`}
          >
            Semua ({orders.length})
          </button>
          {STATUS_OPTIONS.map((opt) => {
            const count = orders.filter((o) => o.status === opt.key).length;
            const active = filterStatus === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilterStatus(opt.key)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                    : 'bg-white text-[#3B3B1A]/75 hover:bg-[#E7EFC7]'
                }`}
              >
                {opt.shortLabel} ({count})
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs font-bold text-[#3B3B1A] gap-2">
            <Clock className="w-4 h-4 text-[#8A784E]" />
            <span>Memuat daftar pesanan...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-[26px] p-8 text-center">
            <p className="text-xs font-bold text-[#3B3B1A]/70">
              Belum ada pesanan di kategori ini.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            <AnimatePresence initial={false}>
              {filteredOrders.map((order) => {
                const currentIdx = STATUS_OPTIONS.findIndex(
                  (s) => s.key === order.status
                );
                const isUpdating = updatingId === order.id;
                const nextStep =
                  currentIdx === 0
                    ? STATUS_OPTIONS[1]
                    : currentIdx === 1
                    ? STATUS_OPTIONS[2]
                    : null;

                return (
                  <motion.article
                    key={order.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="bg-white rounded-[26px] p-4 sm:p-5 shadow-xs border border-[#E7EFC7] space-y-3.5"
                  >
                    {/* Header Kartu Pesanan */}
                    <div className="flex items-start justify-between gap-2 border-b border-[#F6F9EC] pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="bg-[#3B3B1A] text-[#E7EFC7] font-extrabold text-xs px-3 py-1.5 rounded-xl tabular-nums">
                          Meja #{order.table_number}
                        </span>
                        <div>
                          <h2 className="font-extrabold text-[#3B3B1A] text-sm">
                            {order.customer_name}
                          </h2>
                          <p className="text-[11px] text-[#8A784E] font-semibold">
                            #{order.id.slice(0, 6)} • {order.payment_method}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/order/${order.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3B3B1A] bg-[#F6F9EC] hover:bg-[#E7EFC7] px-2.5 py-1.5 rounded-xl transition-colors"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#8A784E]" />
                        <span>Resi</span>
                      </Link>
                    </div>

                    {/* Daftar Item Pesanan */}
                    <div className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${item.id}-${idx}`}
                          className="flex items-center justify-between text-xs sm:text-sm"
                        >
                          <span className="text-[#3B3B1A]">
                            <strong className="font-extrabold">
                              {item.quantity}x
                            </strong>{' '}
                            {item.name}
                          </span>
                          <span className="font-bold text-[#3B3B1A] tabular-nums">
                            Rp {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div className="bg-[#F6F9EC] rounded-2xl px-3.5 py-2 text-xs text-[#3B3B1A]">
                        <span className="font-bold text-[#8A784E]">Catatan: </span>
                        <span>{order.notes}</span>
                      </div>
                    )}

                    {/* Total & Tombol Update 3 Step */}
                    <div className="pt-3 border-t border-[#F6F9EC] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#3B3B1A]/65">
                          Total Tagihan
                        </span>
                        <span className="font-extrabold text-[#3B3B1A] text-base tabular-nums">
                          Rp {formatPrice(order.total_price)}
                        </span>
                      </div>

                      {/* 3 Tombol Step Langsung */}
                      <div className="grid grid-cols-3 gap-2">
                        {STATUS_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const isCurrent = order.status === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={isUpdating || isCurrent}
                              onClick={() => handleUpdateStatus(order.id, opt.key)}
                              className={`py-2.5 px-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#3B3B1A] text-[#E7EFC7] shadow-xs'
                                  : 'bg-[#F6F9EC] hover:bg-[#E7EFC7] text-[#3B3B1A]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Tombol Aksi Cepat ke Tahap Berikutnya */}
                      {nextStep ? (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateStatus(order.id, nextStep.key)}
                          className="w-full bg-[#8A784E] hover:bg-[#75663E] disabled:opacity-60 text-white font-extrabold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>
                            {isUpdating
                              ? 'Memperbarui Status...'
                              : `Lanjut ke ${nextStep.label}`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <div className="w-full bg-[#E7EFC7] text-[#3B3B1A] font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#8A784E]" />
                          <span>Pesanan Selesai Diantar</span>
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </main>
  );
}