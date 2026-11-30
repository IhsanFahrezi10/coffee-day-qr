'use client';

import { motion } from 'framer-motion';
import { Receipt, Coffee, BellRing, CheckCircle2 } from 'lucide-react';
import { OrderStatus } from '@/types';

interface OrderProgressBarProps {
  status: OrderStatus;
}

const STEPS: {
  key: OrderStatus;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'paid',
    label: 'Pesanan Diterima',
    desc: 'Pembayaran terkonfirmasi & masuk antrean bar Coffee Day',
    icon: Receipt,
  },
  {
    key: 'preparing',
    label: 'Sedang Diracik',
    desc: 'Barista & chef kami sedang menyiapkan pesananmu',
    icon: Coffee,
  },
  {
    key: 'ready',
    label: 'Siap Disajikan',
    desc: 'Pesananmu sudah siap & segera diantar ke meja',
    icon: BellRing,
  },
  {
    key: 'completed',
    label: 'Selesai',
    desc: 'Pesanan telah diterima. Selamat menikmati di Coffee Day!',
    icon: CheckCircle2,
  },
];

export default function OrderProgressBar({ status }: OrderProgressBarProps) {
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );
  const progressPercent = (currentIndex / (STEPS.length - 1)) * 100;

  return (
    <div className="bg-white rounded-3xl p-5 shadow-2xs border border-[#AEC8A4]/50">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A784E]">
            Coffee Day Live Tracker
          </span>
          <motion.h2
            key={status}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-base font-extrabold text-[#3B3B1A] tracking-tight mt-0.5"
          >
            {STEPS[currentIndex].label}
          </motion.h2>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#3B3B1A] bg-[#E7EFC7] border border-[#AEC8A4] px-2.5 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-[#3B3B1A] animate-ping" />
          Realtime
        </span>
      </div>

      {/* Horizontal Progress Bar */}
      <div className="relative mb-6 pt-2">
        <div className="h-2.5 bg-[#E7EFC7] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[#AEC8A4] via-[#8A784E] to-[#3B3B1A] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>

        <div className="flex justify-between -mt-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = idx <= currentIndex;
            const isCurrent = idx === currentIndex;

            return (
              <div key={step.key} className="relative flex flex-col items-center">
                {isCurrent && (
                  <motion.span
                    layoutId="activeStepRing"
                    animate={{ scale: [1, 1.45, 1], opacity: [0.55, 0, 0.55] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-[#AEC8A4]"
                  />
                )}
                <motion.div
                  animate={{ scale: isCurrent ? 1.18 : 1 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border-2 transition-colors ${
                    isCompleted
                      ? 'bg-[#3B3B1A] border-[#3B3B1A] text-[#E7EFC7] shadow-sm shadow-[#3B3B1A]/25'
                      : 'bg-white border-[#AEC8A4] text-[#8A784E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vertical Detail Timeline */}
      <div className="space-y-3.5 border-t border-[#E7EFC7] pt-4">
        {STEPS.map((step, idx) => {
          const isCompleted = idx <= currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <motion.div
              key={step.key}
              animate={{ opacity: isCompleted ? 1 : 0.45, x: isCurrent ? 3 : 0 }}
              transition={{ duration: 0.25 }}
              className="flex items-start gap-3"
            >
              <div
                className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 transition-all ${
                  isCurrent
                    ? 'bg-[#3B3B1A] ring-4 ring-[#E7EFC7] scale-110'
                    : isCompleted
                    ? 'bg-[#8A784E]'
                    : 'bg-[#AEC8A4]/60'
                }`}
              />
              <div className="flex-1">
                <p
                  className={`text-xs font-bold ${
                    isCompleted ? 'text-[#3B3B1A]' : 'text-[#3B3B1A]/50'
                  }`}
                >
                  {step.label}
                </p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    isCurrent ? 'text-[#3B3B1A]/75' : 'text-[#3B3B1A]/45'
                  }`}
                >
                  {step.desc}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}