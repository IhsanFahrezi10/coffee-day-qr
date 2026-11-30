'use client';

import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export default function BrandLogo({
  className = 'w-8 h-8 object-contain',
  alt = 'Coffee Day Logo',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-9 h-9 rounded-[14px] bg-[#3B3B1A] flex items-center justify-center text-[#E7EFC7] shrink-0">
        <Coffee className="w-4.5 h-4.5" strokeWidth={1.85} />
      </div>
    );
  }

  return (
    <img
      src="/logo-cd.png"
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} shrink-0 select-none`}
    />
  );
}