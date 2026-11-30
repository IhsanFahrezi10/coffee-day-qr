'use client';

import { useState } from 'react';
import { Coffee, BellRing, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Order, OrderStatus } from '@/types';

interface AdminOrderCardProps {
  order: Order;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}

const STATUS_BADGE: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  paid: {
    label: 'Baru Masuk (Lunas)',
    className: 'bg-[#E7EFC7] text-[#3B3B1A] border-[#AEC8A4]',
  },
  preparing: {
    label: 'Sedang Diracik',
    className: 'bg-[#8A784E]/15 text-[#8A784E] border-[#8A784E]/40',
  },
  ready: {
    label: 'Siap Diantar',
    className: 'bg-[#AEC8A4]/40 text-[#3B3B1A] border-[#8A784E]',
  },
  completed: {
    label: 'Selesai',
    className: 'bg-[#3B3B1A] text-[#E7EFC7] border-[#3B3B1A]',
  },
};

export default function AdminOrderCard({
  order,
  onUpdateStatus,
}: AdminOrderCardProps) {
  const [updating, setUpdating] = useState(false);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('id-ID').format(price);

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleNext = async (nextStatus: OrderStatus) => {
    setUpdating(true);
    await onUpdateStatus(order.id, nextStatus);
    setUpdating(false);
  };

  const badge = STATUS_BADGE[order.status] || STATUS_BADGE.paid;

  return (
    <div className="bg-white rounded-2xl p-4 shadow-2xs border border-[#AEC8A4]/50 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E7EFC7]">
          <div className="flex items-center gap-2.5">
            <span className="bg-[#3B3B1A] text-[#E7EFC7] font-extrabold text-xs px-3 py-1.5 rounded-xl">
              Meja {order.table_number}
            </span>
            <div>
              <p className="font-bold text-[#3B3B1A] text-sm leading-tight">
                {order.customer_name}
              </p>
              <p className="text-[11px] text-[#8A784E] flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" /> {formatTime(order.created_at)} • #{order.id.slice(0, 6).toUpperCase()}
              </p>
            </div>
          </div>

          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="py-3 space-y-1.5">
          {order.items.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className="flex items-center justify-between text-xs"
            >
              <span className="text-[#3B3B1A] font-medium">
                <strong className="text-[#8A784E]">{item.quantity}x</strong>{' '}
                {item.name}
              </span>
              <span className="text-[#3B3B1A]/70 tabular-nums">
                Rp {formatPrice(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-[#E7EFC7] flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] text-[#8A784E] uppercase font-bold">
            Total ({order.payment_method})
          </p>
          <p className="font-extrabold text-[#3B3B1A] text-sm tabular-nums">
            Rp {formatPrice(order.total_price)}
          </p>
        </div>

        <div>
          {order.status === 'paid' && (
            <button
              disabled={updating}
              onClick={() => handleNext('preparing')}
              className="bg-[#8A784E] hover:bg-[#3B3B1A] text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {updating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Coffee className="w-3.5 h-3.5" />
              )}
              <span>Mulai Racik</span>
            </button>
          )}

          {order.status === 'preparing' && (
            <button
              disabled={updating}
              onClick={() => handleNext('ready')}
              className="bg-[#3B3B1A] hover:bg-[#8A784E] text-[#E7EFC7] font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {updating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BellRing className="w-3.5 h-3.5" />
              )}
              <span>Siap Diantar</span>
            </button>
          )}

          {order.status === 'ready' && (
            <button
              disabled={updating}
              onClick={() => handleNext('completed')}
              className="bg-[#AEC8A4] hover:bg-[#3B3B1A] text-[#3B3B1A] hover:text-[#E7EFC7] font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {updating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>Selesaikan</span>
            </button>
          )}

          {order.status === 'completed' && (
            <span className="text-xs font-bold text-[#8A784E] flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Tuntas
            </span>
          )}
        </div>
      </div>
    </div>
  );
}