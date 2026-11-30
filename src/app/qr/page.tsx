'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ExternalLink, Coffee, ArrowLeft } from 'lucide-react';

const TABLES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'];

export default function QrGeneratorPage() {
  const [baseUrl, setBaseUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  return (
    <main className="min-h-screen bg-[#F6F9EC] pb-12">
      <header className="bg-white border-b border-[#AEC8A4]/40 sticky top-0 z-30 print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="p-2 rounded-xl bg-[#E7EFC7] text-[#3B3B1A] hover:bg-[#AEC8A4]/60"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-extrabold text-[#3B3B1A] text-base leading-none">
                QR Code Meja — Coffee Day
              </h1>
              <p className="text-[11px] text-[#8A784E] mt-1">
                Scan menggunakan kamera HP untuk langsung pesan sesuai meja
              </p>
            </div>
          </div>

          <button
            onClick={() => window.print()}
            className="bg-[#3B3B1A] hover:bg-[#8A784E] text-[#E7EFC7] font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print QR</span>
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="bg-white p-4 rounded-2xl border border-[#AEC8A4]/50 shadow-2xs print:hidden">
          <label className="block text-xs font-bold text-[#3B3B1A] mb-1.5">
            Domain / URL Aplikasi (Otomatis menyesuaikan link saat dibuka)
          </label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://coffee-day.vercel.app"
            className="w-full px-3.5 py-2 text-xs bg-[#F6F9EC] border border-[#AEC8A4] rounded-xl text-[#3B3B1A] focus:outline-none focus:border-[#8A784E]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {TABLES.map((table) => {
            const targetUrl = `${baseUrl}/?meja=${table}`;

            return (
              <div
                key={table}
                className="bg-white rounded-2xl p-4 border border-[#AEC8A4] shadow-2xs flex flex-col items-center text-center"
              >
                <div className="flex items-center gap-1.5 text-[#8A784E] font-extrabold text-xs mb-2">
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Coffee Day.</span>
                </div>

                <div className="p-2.5 bg-[#E7EFC7]/35 rounded-xl border border-[#AEC8A4]/60">
                  {baseUrl && (
                    <QRCodeSVG
                      value={targetUrl}
                      size={130}
                      level="M"
                      fgColor="#3B3B1A"
                    />
                  )}
                </div>

                <div className="mt-3">
                  <span className="inline-block bg-[#3B3B1A] text-[#E7EFC7] font-extrabold text-xs px-3.5 py-1 rounded-full">
                    MEJA {table}
                  </span>
                  <p className="text-[10px] text-[#8A784E] mt-1.5">
                    Scan untuk pesan di Coffee Day
                  </p>
                </div>

                <a
                  href={`/?meja=${table}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 text-[11px] font-bold text-[#8A784E] hover:text-[#3B3B1A] hover:underline flex items-center gap-1 print:hidden"
                >
                  <span>Tes Buka</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}