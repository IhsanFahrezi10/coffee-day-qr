'use client';

import { motion } from 'framer-motion';
import { Receipt, ChefHat, BellRing, CheckCircle2 } from 'lucide-react';
import { OrderStatus } from '@/types';

interface OrderProgressBarProps {
  status: OrderStatus;
}

const STEPS: {
  key: OrderStatus;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { key: 'paid', label: 'Diterima', icon: Receipt },
  { key: 'preparing', label: 'Dimasak', icon: ChefHat },
  { key: 'ready', label: 'Siap', icon: BellRing },
  { key: 'completed', label: 'Selesai', icon: CheckCircle2 },
];

export default function OrderProgressBar({ status }: OrderProgressBarProps) {
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );
  const progressPercent = (currentIndex / (STEPS.length - 1)) * 100;

  return (
    <section className="bg-white rounded-3xl px-5 py-5 shadow-2xs">
      <div className="relative pt-1">
        {/* Track Garis */}
        <div className="mx-4 h-1.5 bg-[#E7EFC7] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[#3B3B1A] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ type: 'spring', stiffness: 130, damping: 22 }}
          />
        </div>

        {/* 4 Node Ikon + 1 Kata Keterangan */}
        <div className="grid grid-cols-4 -mt-5">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = idx <= currentIndex;
            const isCurrent = idx === currentIndex;

            return (
              <div key={step.key} className="flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  {isCurrent && (
                    <motion.span
                      animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-full bg-[#AEC8A4]"
                    />
                  )}
                  <motion.div
                    animate={{ scale: isCurrent ? 1.12 : 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isCompleted
                        ? 'bg-[#3B3B1A] text-[#E7EFC7] shadow-sm shadow-[#3B3B1A]/20'
                        : 'bg-[#F6F9EC] text-[#8A784E]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                  </motion.div>
                </div>

                <span
                  className={`mt-2 text-[11px] tracking-tight transition-colors ${
                    isCurrent
                      ? 'font-extrabold text-[#3B3B1A]'
                      : isCompleted
                      ? 'font-bold text-[#3B3B1A]/80'
                      : 'font-medium text-[#8A784E]/70'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}