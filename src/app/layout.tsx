import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Coffee Day — Self-Order QR Cafe',
  description: 'Pesan kopi & hidangan favorit langsung dari meja di Coffee Day',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${plusJakarta.className} antialiased bg-[#F6F9EC] text-[#3B3B1A] selection:bg-[#8A784E] selection:text-[#E7EFC7]`}
      >
        {children}
      </body>
    </html>
  );
}