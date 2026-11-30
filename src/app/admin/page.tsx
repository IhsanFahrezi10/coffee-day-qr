'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Receipt,
  QrCode,
  Download,
  Copy,
  Check,
  Plus,
  Search,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus } from '@/types';
import BrandLogo from '@/components/ui/BrandLogo';
import { generateQrMatrix } from '@/lib/qrGenerator';

const DEFAULT_PRODUCTION_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') ||
  'https://order-coffee-day.vercel.app';

function resolvePublicBaseUrl(origin?: string): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.trim().replace(/\/+$/, '');
  }
  if (!origin) return DEFAULT_PRODUCTION_URL;

  const isVercelPreview =
    origin.includes('-git-') ||
    origin.includes('-projects.vercel.app') ||
    origin.includes('localhost');

  return isVercelPreview ? DEFAULT_PRODUCTION_URL : origin.replace(/\/+$/, '');
}

function IconCheckStep({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function IconBrewStep({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

function IconServeStep({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

const STATUS_OPTIONS: {
  key: OrderStatus;
  step: number;
  label: string;
  shortLabel: string;
  Icon: typeof IconCheckStep;
}[] = [
  {
    key: 'paid',
    step: 1,
    label: '1. Diterima',
    shortLabel: 'Diterima',
    Icon: IconCheckStep,
  },
  {
    key: 'preparing',
    step: 2,
    label: '2. Dimasak',
    shortLabel: 'Dimasak',
    Icon: IconBrewStep,
  },
  {
    key: 'ready',
    step: 3,
    label: '3. Selesai',
    shortLabel: 'Selesai',
    Icon: IconServeStep,
  },
];

function TableQrPreview({ url, tableLabel }: { url: string; tableLabel: string }) {
  const matrix = useMemo(() => generateQrMatrix(url), [url]);
  const size = matrix.length;

  return (
    <div className="relative aspect-square w-full bg-white rounded-2xl p-3 border border-[#E7EFC7] flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full block"
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR Code Meja ${tableLabel}`}
      >
        <rect width={size} height={size} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((dark, c) =>
            dark ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill="#3B3B1A"
              />
            ) : null
          )
        )}
      </svg>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[22%] h-[22%] min-w-[32px] min-h-[32px] rounded-xl bg-white p-1.5 shadow-sm ring-2 ring-[#E7EFC7] flex items-center justify-center">
          <BrandLogo className="w-full h-full object-contain" />
        </div>
      </div>
    </div>
  );
}

export default function CashierDashboardPage() {
  const [activeTab, setActiveTab] = useState<'orders' | 'qr'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [baseUrl, setBaseUrl] = useState(DEFAULT_PRODUCTION_URL);
  const [tableCount, setTableCount] = useState(12);
  const [customTableInput, setCustomTableInput] = useState('');
  const [extraTables, setExtraTables] = useState<string[]>([]);
  const [copiedTable, setCopiedTable] = useState<string | null>(null);
  const [downloadingTable, setDownloadingTable] = useState<string | null>(null);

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
    if (typeof window !== 'undefined' && window.location?.origin) {
      setBaseUrl(resolvePublicBaseUrl(window.location.origin));
    }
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

  const formatShortTime = (iso?: string) => {
    if (!iso) return 'Baru saja';
    return new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const activeOrdersCount = orders.filter((o) => o.status !== 'ready').length;
  const completedOrdersCount = orders.filter((o) => o.status === 'ready').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total_price || 0), 0);

  const filteredOrders = orders.filter((o) => {
    const matchStatus = filterStatus === 'all' || o.status === filterStatus;
    const q = searchTerm.trim().toLowerCase();
    const matchQuery =
      !q ||
      o.customer_name.toLowerCase().includes(q) ||
      String(o.table_number).toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const tableList = useMemo(() => {
    const base = Array.from({ length: tableCount }, (_, idx) =>
      String(idx + 1).padStart(2, '0')
    );
    const merged = [...base];
    for (const extra of extraTables) {
      if (!merged.includes(extra)) merged.push(extra);
    }
    return merged;
  }, [tableCount, extraTables]);

  const trimmedBase = baseUrl.trim().replace(/\/+$/, '') || DEFAULT_PRODUCTION_URL;
  const cleanBaseUrl = /^https?:\/\//i.test(trimmedBase)
    ? trimmedBase
    : `https://${trimmedBase}`;

  const isPreviewDomain =
    cleanBaseUrl.includes('-git-') ||
    cleanBaseUrl.includes('-projects.vercel.app');

  const handleAddCustomTable = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTableInput.trim().toUpperCase();
    if (!cleaned) return;
    const formatted = /^\d+$/.test(cleaned)
      ? cleaned.padStart(2, '0')
      : cleaned;
    if (!tableList.includes(formatted)) {
      setExtraTables((prev) => [...prev, formatted]);
    }
    setCustomTableInput('');
  };

  const handleCopyTableUrl = async (tableNum: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTable(tableNum);
      setTimeout(() => setCopiedTable(null), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownloadTableQr = async (tableNum: string, url: string) => {
    setDownloadingTable(tableNum);
    try {
      const dpr = 2;
      const width = 460;
      const height = 552;
      const canvas = document.createElement('canvas');
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#3B3B1A';
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, width - 28, height - 28);

      ctx.fillStyle = '#3B3B1A';
      ctx.fillRect(14, 14, width - 28, 76);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#E7EFC7';
      ctx.font = '900 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('COFFEE DAY.', width / 2, 52);

      ctx.fillStyle = '#AEC8A4';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillText('SCAN QR UNTUK PESAN MENU', width / 2, 73);

      ctx.fillStyle = '#F6F9EC';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 84, 108, 168, 38, 19);
      ctx.fill();
      ctx.strokeStyle = '#AEC8A4';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#3B3B1A';
      ctx.font = '900 16px system-ui, -apple-system, sans-serif';
      ctx.fillText(`MEJA #${tableNum}`, width / 2, 133);

      const matrix = generateQrMatrix(url);
      const count = matrix.length;
      const qrSize = 310;
      const qrLeft = (width - qrSize) / 2;
      const qrTop = 166;
      const cellSize = qrSize / count;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrLeft - 8, qrTop - 8, qrSize + 16, qrSize + 16);

      ctx.fillStyle = '#3B3B1A';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (matrix[r][c]) {
            ctx.fillRect(
              qrLeft + c * cellSize,
              qrTop + r * cellSize,
              Math.ceil(cellSize),
              Math.ceil(cellSize)
            );
          }
        }
      }

      const medallionSize = 64;
      const medX = width / 2 - medallionSize / 2;
      const medY = qrTop + qrSize / 2 - medallionSize / 2;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(medX, medY, medallionSize, medallionSize, 16);
      ctx.fill();
      ctx.strokeStyle = '#E7EFC7';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const logoDom = document.querySelector(
        '#admin-brand-logo img'
      ) as HTMLImageElement | null;

      let logoImg: HTMLImageElement | null = null;
      if (logoDom?.src) {
        logoImg = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(logoDom.complete ? logoDom : null);
          img.src = logoDom.src;
        });
      }

      if (logoImg && logoImg.naturalWidth > 0) {
        const pad = 10;
        ctx.drawImage(
          logoImg,
          medX + pad,
          medY + pad,
          medallionSize - pad * 2,
          medallionSize - pad * 2
        );
      } else {
        ctx.fillStyle = '#3B3B1A';
        ctx.font = '900 18px system-ui, -apple-system, sans-serif';
        ctx.fillText('CD.', width / 2, qrTop + qrSize / 2 + 6);
      }

      ctx.fillStyle = '#3B3B1A';
      ctx.font = '800 13px system-ui, -apple-system, sans-serif';
      ctx.fillText('Arahkan kamera HP ke kode QR di atas', width / 2, 514);

      const link = document.createElement('a');
      link.download = `QR-Meja-${tableNum}-CoffeeDay.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloadingTable(null);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#F6F9EC] pb-14 text-[#3B3B1A]">
      <header className="sticky top-0 z-30 bg-[#F6F9EC]/92 backdrop-blur-xl border-b border-[#3B3B1A]/10">
        <div className="max-w-4xl mx-auto h-15 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              id="admin-brand-logo"
              className="w-8 h-8 rounded-xl bg-white border border-[#E7EFC7] flex items-center justify-center p-1"
            >
              <BrandLogo className="w-6 h-6 object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-black text-sm sm:text-base tracking-[-0.025em] leading-none">
                  COFFEE DAY<span className="text-[#8A784E]">.</span>
                </h1>
                <span className="text-[9px] font-black uppercase tracking-[0.14em] bg-[#3B3B1A] text-[#E7EFC7] px-2 py-0.5 rounded-md">
                  POS Kasir
                </span>
              </div>
              <p className="text-[10px] font-medium text-[#3B3B1A]/60 mt-0.5">
                Jl. Sultan Hasanuddin No.9 • Binjai
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={fetchOrders}
              title="Muat ulang pesanan"
              aria-label="Muat ulang pesanan"
              className="h-9 w-9 rounded-xl bg-white border border-[#E7EFC7] text-[#3B3B1A] hover:bg-[#E7EFC7] flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.1} />
            </button>
            <Link
              href="/"
              className="h-9 inline-flex items-center gap-1.5 text-xs font-extrabold bg-[#3B3B1A] hover:bg-[#2A2A12] text-[#E7EFC7] px-3.5 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Katalog</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E7EFC7] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A784E]">
              Antrean Aktif
            </span>
            <p className="text-right font-black text-xl sm:text-2xl tabular-nums tracking-[-0.03em] mt-2">
              {activeOrdersCount}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E7EFC7] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A784E]">
              Selesai
            </span>
            <p className="text-right font-black text-xl sm:text-2xl tabular-nums tracking-[-0.03em] mt-2">
              {completedOrdersCount}
            </p>
          </div>

          <div className="bg-[#3B3B1A] text-white rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#AEC8A4]">
              Total Omzet
            </span>
            <p className="text-right font-black text-base sm:text-xl text-[#E7EFC7] tabular-nums tracking-[-0.03em] mt-2 truncate">
              Rp {formatPrice(totalRevenue)}
            </p>
          </div>
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-white p-1.5 rounded-2xl border border-[#E7EFC7]">
          <div className="grid grid-cols-2 sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`h-10 px-4 rounded-xl text-xs font-extrabold tracking-tight flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                  : 'text-[#3B3B1A]/70 hover:bg-[#F6F9EC]'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Pesanan Masuk ({orders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`h-10 px-4 rounded-xl text-xs font-extrabold tracking-tight flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'qr'
                  ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                  : 'text-[#3B3B1A]/70 hover:bg-[#F6F9EC]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Kode QR Meja ({tableList.length})</span>
            </button>
          </div>

          {activeTab === 'orders' && (
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#8A784E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari meja, nama, kode..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-8.5 pr-3 bg-[#F6F9EC] rounded-xl text-xs font-semibold text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 focus:outline-none focus:ring-2 focus:ring-[#8A784E]/35"
              />
            </div>
          )}
        </div>

        {activeTab === 'orders' && (
          <div className="space-y-3.5">
            <div className="flex items-center sm:justify-end gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                  filterStatus === 'all'
                    ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                    : 'bg-white border border-[#E7EFC7] text-[#3B3B1A]/75 hover:bg-[#E7EFC7]'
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
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3B3B1A] text-[#E7EFC7]'
                        : 'bg-white border border-[#E7EFC7] text-[#3B3B1A]/75 hover:bg-[#E7EFC7]'
                    }`}
                  >
                    {opt.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16 text-xs font-bold gap-2">
                <Clock className="w-4 h-4 text-[#8A784E]" />
                <span>Memuat daftar pesanan...</span>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#E7EFC7]">
                <p className="text-xs font-bold text-[#3B3B1A]/65">
                  Tidak ada pesanan yang cocok.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                <AnimatePresence initial={false}>
                  {filteredOrders.map((order) => {
                    const currentIdx = STATUS_OPTIONS.findIndex(
                      (s) => s.key === order.status
                    );
                    const safeIdx = currentIdx === -1 ? 1 : currentIdx;
                    const isUpdating = updatingId === order.id;
                    const nextStep =
                      safeIdx === 0
                        ? STATUS_OPTIONS[1]
                        : safeIdx === 1
                        ? STATUS_OPTIONS[2]
                        : null;

                    return (
                      <motion.article
                        key={order.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        className="bg-white rounded-[24px] p-4 sm:p-5 border border-[#E7EFC7] shadow-2xs space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#3B3B1A]/15 pb-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-[#3B3B1A] text-[#E7EFC7] flex flex-col items-center justify-center shrink-0">
                              <span className="text-[8px] font-bold uppercase tracking-widest text-[#AEC8A4] leading-none">
                                Meja
                              </span>
                              <span className="font-black text-sm tabular-nums leading-tight mt-0.5">
                                {order.table_number}
                              </span>
                            </div>

                            <div className="min-w-0">
                              <h2 className="font-black text-sm sm:text-base tracking-[-0.02em] truncate">
                                {order.customer_name}
                              </h2>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[11px] font-extrabold text-[#8A784E]">
                                  {order.payment_method}
                                </span>
                                <span className="text-[#3B3B1A]/25">•</span>
                                <span className="text-[11px] font-semibold text-[#3B3B1A]/60 tabular-nums">
                                  {formatShortTime(order.created_at)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="font-mono text-[11px] font-extrabold bg-[#F6F9EC] px-2.5 py-0.5 rounded-md tracking-wider">
                              #{order.id.slice(0, 6).toUpperCase()}
                            </span>
                            <Link
                              href={`/order/${order.id}`}
                              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#8A784E] hover:text-[#3B3B1A] transition-colors"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Lihat Struk</span>
                            </Link>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {order.items.map((item, idx) => (
                            <div
                              key={`${item.id}-${idx}`}
                              className="flex items-baseline justify-between gap-3 text-xs sm:text-sm"
                            >
                              <div className="min-w-0">
                                <span className="inline-block min-w-[26px] font-black text-[#8A784E] tabular-nums">
                                  {item.quantity}×
                                </span>
                                <span className="font-semibold tracking-[-0.01em]">
                                  {item.name}
                                </span>
                              </div>
                              <span className="font-bold tabular-nums text-right shrink-0">
                                Rp {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {order.notes && (
                          <div className="bg-[#F6F9EC] rounded-xl px-3.5 py-2 text-xs">
                            <span className="font-extrabold text-[#8A784E] uppercase tracking-wider text-[10px] mr-1.5">
                              Catatan:
                            </span>
                            <span className="font-medium">{order.notes}</span>
                          </div>
                        )}

                        <div className="pt-3 border-t border-dashed border-[#3B3B1A]/15 space-y-3">
                          <div className="flex items-baseline justify-between">
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#3B3B1A]/55">
                              Total Tagihan
                            </span>
                            <span className="font-black text-base sm:text-lg tabular-nums tracking-[-0.025em] text-right">
                              Rp {formatPrice(order.total_price)}
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
                            <div className="grid grid-cols-3 gap-1.5 bg-[#F6F9EC] p-1 rounded-xl">
                              {STATUS_OPTIONS.map((opt) => {
                                const { Icon } = opt;
                                const isCurrent = order.status === opt.key;
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    disabled={isUpdating || isCurrent}
                                    onClick={() =>
                                      handleUpdateStatus(order.id, opt.key)
                                    }
                                    className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                                      isCurrent
                                        ? 'bg-[#3B3B1A] text-[#E7EFC7] shadow-2xs'
                                        : 'text-[#3B3B1A]/75 hover:bg-[#E7EFC7]'
                                    }`}
                                  >
                                    <Icon className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{opt.label}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {nextStep ? (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  handleUpdateStatus(order.id, nextStep.key)
                                }
                                className="h-11 px-4 bg-[#8A784E] hover:bg-[#75663E] disabled:opacity-60 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                              >
                                <span>
                                  {isUpdating
                                    ? 'Menyimpan...'
                                    : `Lanjut ${nextStep.shortLabel}`}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <div className="h-11 px-4 bg-[#E7EFC7] text-[#3B3B1A] font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shrink-0">
                                <IconCheckStep className="w-3.5 h-3.5 text-[#8A784E]" />
                                <span>Selesai</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {activeTab === 'qr' && (
          <section className="space-y-4">
            <div className="bg-white rounded-[24px] p-4 sm:p-5 border border-[#E7EFC7] space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A784E] block">
                    QR Table Generator
                  </span>
                  <h2 className="font-black text-base tracking-[-0.02em]">
                    Kode QR Meja dengan Logo Coffee Day
                  </h2>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setTableCount((c) => Math.max(1, c - 1))}
                    className="h-9 px-3 rounded-xl bg-[#F6F9EC] hover:bg-[#E7EFC7] text-xs font-extrabold cursor-pointer"
                  >
                    -1 Meja
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableCount((c) => c + 1)}
                    className="h-9 px-3 rounded-xl bg-[#3B3B1A] text-[#E7EFC7] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Meja</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-8">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#3B3B1A]/60 block mb-1">
                    Domain Production Aplikasi
                  </label>
                  <input
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://order-coffee-day.vercel.app"
                    className="w-full h-10 px-3.5 bg-[#F6F9EC] rounded-xl text-xs font-mono font-semibold text-[#3B3B1A] focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40"
                  />
                  {isPreviewDomain && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                      <span>
                        URL preview Vercel butuh login. Pakai domain production biar langsung kebuka.
                      </span>
                      <button
                        type="button"
                        onClick={() => setBaseUrl(DEFAULT_PRODUCTION_URL)}
                        className="underline font-extrabold shrink-0 cursor-pointer"
                      >
                        Pakai Production
                      </button>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAddCustomTable}
                  className="sm:col-span-4 flex items-end gap-1.5"
                >
                  <div className="flex-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#3B3B1A]/60 block mb-1">
                      Meja Khusus / VIP
                    </label>
                    <input
                      type="text"
                      value={customTableInput}
                      onChange={(e) => setCustomTableInput(e.target.value)}
                      placeholder="Misal: VIP-1"
                      className="w-full h-10 px-3 bg-[#F6F9EC] rounded-xl text-xs font-bold text-[#3B3B1A] placeholder:text-[#3B3B1A]/40 focus:outline-none focus:ring-2 focus:ring-[#8A784E]/40"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-3.5 bg-[#E7EFC7] hover:bg-[#DCE7B2] text-[#3B3B1A] font-extrabold text-xs rounded-xl cursor-pointer shrink-0"
                  >
                    Buat
                  </button>
                </form>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {tableList.map((tableNum) => {
                const tableUrl = `${cleanBaseUrl}/?meja=${encodeURIComponent(
                  tableNum
                )}`;
                const isCopied = copiedTable === tableNum;
                const isDownloading = downloadingTable === tableNum;

                return (
                  <article
                    key={tableNum}
                    className="bg-white rounded-[24px] p-3.5 border border-[#E7EFC7] shadow-2xs flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="bg-[#3B3B1A] text-[#E7EFC7] text-xs font-black px-2.5 py-1 rounded-lg tabular-nums tracking-tight">
                        MEJA #{tableNum}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#8A784E]">
                        /?meja={tableNum}
                      </span>
                    </div>

                    <TableQrPreview url={tableUrl} tableLabel={tableNum} />

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyTableUrl(tableNum, tableUrl)}
                        className="h-9 bg-[#F6F9EC] hover:bg-[#E7EFC7] text-[#3B3B1A] font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#8A784E]" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#8A784E]" />
                            <span>Link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => handleDownloadTableQr(tableNum, tableUrl)}
                        className="h-9 bg-[#3B3B1A] hover:bg-[#2A2A12] text-[#E7EFC7] font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#AEC8A4]" />
                        <span>{isDownloading ? '...' : 'QR HD'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}