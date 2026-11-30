'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Coffee,
  Lock,
  QrCode,
  ShoppingBag,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus } from '@/types';
import AdminOrderCard from '@/components/admin/AdminOrderCard';

const DEMO_PIN = '1234';

export default function AdminDashboardPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem('coffeeday_admin_unlocked') === 'true') {
        setUnlocked(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!unlocked) return;

    async function fetchOrders() {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setOrders(data as Order[]);
      }
      setLoading(false);
    }

    fetchOrders();

    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders((prev) => [payload.new as Order, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === payload.new.id ? (payload.new as Order) : o
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [unlocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === DEMO_PIN) {
      sessionStorage.setItem('coffeeday_admin_unlocked', 'true');
      setUnlocked(true);
    } else {
      alert('PIN salah! Gunakan PIN demo: 1234');
    }
  };

  const handleUpdateStatus = async (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId);
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  if (!unlocked) {
    return (
      <main className="min-h-screen bg-[#F6F9EC] flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-sm border border-[#AEC8A4]/50 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#E7EFC7] text-[#3B3B1A] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-[#3B3B1A] text-base">
              Coffee Day Bar & Kitchen
            </h1>
            <p className="text-xs text-[#8A784E] mt-1">
              Masukkan PIN untuk kontrol status demo (PIN: 1234)
            </p>
          </div>
          <input
            type="password"
            maxLength={6}
            placeholder="••••"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="w-full text-center tracking-[0.5em] font-bold text-lg py-2.5 bg-[#F6F9EC] border border-[#AEC8A4] rounded-xl focus:outline-none focus:border-[#8A784E] text-[#3B3B1A]"
          />
          <button
            type="submit"
            className="w-full bg-[#3B3B1A] hover:bg-[#8A784E] text-[#E7EFC7] font-bold text-xs py-3 rounded-xl transition-colors cursor-pointer"
          >
            Masuk Dashboard
          </button>
        </form>
      </main>
    );
  }

  const activeOrders = orders.filter((o) => o.status !== 'completed');
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalRevenue = orders.reduce((sum, o) => sum + o.total_price, 0);
  const displayedOrders = filter === 'active' ? activeOrders : orders;

  return (
    <main className="min-h-screen bg-[#F6F9EC] pb-12">
      <header className="bg-white border-b border-[#AEC8A4]/40 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#3B3B1A] text-[#E7EFC7] flex items-center justify-center">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-[#3B3B1A] text-base leading-none">
                Coffee Day<span className="text-[#8A784E]">.</span> Bar Panel
              </h1>
              <p className="text-[11px] text-[#8A784E] font-semibold mt-1">
                ● Live Realtime Sync Aktif
              </p>
            </div>
          </div>

          <Link
            href="/qr"
            className="bg-[#E7EFC7] hover:bg-[#AEC8A4]/60 text-[#3B3B1A] border border-[#AEC8A4] text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <QrCode className="w-4 h-4 text-[#8A784E]" />
            <span>Cetak QR Meja</span>
          </Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-[#AEC8A4]/50 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E7EFC7] text-[#3B3B1A] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#8A784E] font-semibold">Pesanan Aktif</p>
              <p className="text-xl font-extrabold text-[#3B3B1A] tabular-nums">
                {activeOrders.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-[#AEC8A4]/50 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#AEC8A4]/40 text-[#3B3B1A] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#8A784E] font-semibold">Pesanan Selesai</p>
              <p className="text-xl font-extrabold text-[#3B3B1A] tabular-nums">
                {completedOrders.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-[#AEC8A4]/50 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#8A784E]/15 text-[#8A784E] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#8A784E] font-semibold">Total Transaksi</p>
              <p className="text-xl font-extrabold text-[#3B3B1A] tabular-nums">
                Rp {formatPrice(totalRevenue)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('active')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'active'
                ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                : 'bg-white text-[#3B3B1A] border border-[#AEC8A4]/60'
            }`}
          >
            Antrean Aktif ({activeOrders.length})
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                : 'bg-white text-[#3B3B1A] border border-[#AEC8A4]/60'
            }`}
          >
            Semua Riwayat ({orders.length})
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 bg-white rounded-2xl animate-pulse border border-[#AEC8A4]/40"
              />
            ))}
          </div>
        ) : displayedOrders.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedOrders.map((order) => (
              <AdminOrderCard
                key={order.id}
                order={order}
                onUpdateStatus={handleUpdateStatus}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-12 text-center border border-[#AEC8A4]/50">
            <p className="text-sm font-bold text-[#3B3B1A]">
              Belum ada pesanan masuk di Coffee Day.
            </p>
            <p className="text-xs text-[#8A784E] mt-1">
              Coba scan QR meja atau buka halaman utama lalu buat pesanan demo.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}