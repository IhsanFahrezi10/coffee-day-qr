import { jsPDF } from 'jspdf';
import { Order } from '@/types';

const formatPrice = (price: number) =>
  new Intl.NumberFormat('id-ID').format(price);

function loadImageAsDataUrl(src: string): Promise<{
  dataUrl: string;
  format: 'PNG' | 'JPEG';
} | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 256;
        canvas.height = img.naturalHeight || 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({ dataUrl, format: 'PNG' });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function downloadReceiptPdf(order: Order) {
  const hasNotes = Boolean(order.notes && order.notes.trim().length > 0);
  const pageWidth = 80;
  const pageHeight = Math.max(
    132,
    78 + (hasNotes ? 8 : 0) + order.items.length * 10 + 36
  );

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageWidth, pageHeight],
  });

  const centerX = pageWidth / 2;
  const leftX = 6;
  const rightX = pageWidth - 6;

  // 1. Logo 2D Coffee Day (/logo-cd.png) dengan fallback vektor
  const logoAsset = await loadImageAsDataUrl('/logo-cd.png');
  if (logoAsset) {
    const logoSize = 15;
    doc.addImage(
      logoAsset.dataUrl,
      logoAsset.format,
      centerX - logoSize / 2,
      6.5,
      logoSize,
      logoSize
    );
  } else {
    doc.setFillColor(59, 59, 26);
    doc.roundedRect(centerX - 6.5, 7, 13, 13, 3, 3, 'F');
    doc.setDrawColor(231, 239, 199);
    doc.setLineWidth(0.7);
    doc.roundedRect(centerX - 3.2, 12.2, 5.6, 4.6, 1, 1, 'S');
  }

  // 2. Nama Cafe
  doc.setTextColor(59, 59, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('COFFEE DAY.', centerX, 26.5, { align: 'center' });

  doc.setTextColor(138, 120, 78);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Freshly Brewed • Self-Order Receipt', centerX, 30.5, {
    align: 'center',
  });

  const drawDashedLine = (yPos: number) => {
    doc.setDrawColor(174, 200, 164);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(leftX, yPos, rightX, yPos);
    doc.setLineDashPattern([], 0);
  };

  drawDashedLine(34.5);

  // 3. Info Pesanan, Meja, Pemesan & Catatan
  let y = 39.5;
  const shortOrderId = `#${order.id.slice(0, 6).toUpperCase()}`;
  const orderTime = new Date(order.created_at).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const metaRows: [string, string][] = [
    ['No. Pesanan', shortOrderId],
    ['Nomor Meja', `Meja ${order.table_number}`],
    ['Nama Pemesan', order.customer_name],
    ['Waktu', orderTime],
    ['Pembayaran', order.payment_method],
  ];

  if (hasNotes && order.notes) {
    const cleanNote =
      order.notes.trim().length > 26
        ? `${order.notes.trim().slice(0, 25)}...`
        : order.notes.trim();
    metaRows.push(['Catatan', cleanNote]);
  }

  metaRows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(110, 110, 90);
    doc.text(label, leftX, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(59, 59, 26);
    doc.text(String(value), rightX, y, { align: 'right' });
    y += 4.6;
  });

  drawDashedLine(y);
  y += 5;

  // 4. Rincian Menu
  order.items.forEach((item) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(59, 59, 26);
    const itemName =
      item.name.length > 30 ? `${item.name.slice(0, 29)}...` : item.name;
    doc.text(itemName, leftX, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(138, 120, 78);
    doc.text(`${item.quantity} x Rp ${formatPrice(item.price)}`, leftX, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(59, 59, 26);
    doc.text(`Rp ${formatPrice(item.price * item.quantity)}`, rightX, y, {
      align: 'right',
    });
    y += 5.5;
  });

  drawDashedLine(y);
  y += 5.5;

  // 5. Total Pembayaran
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(59, 59, 26);
  doc.text('TOTAL BAYAR', leftX, y);
  doc.text(`Rp ${formatPrice(order.total_price)}`, rightX, y, {
    align: 'right',
  });

  y += 5;
  drawDashedLine(y);
  y += 6.5;

  // 6. Ucapan Terima Kasih
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(59, 59, 26);
  doc.text('Terima kasih telah berkunjung ke Coffee Day.', centerX, y, {
    align: 'center',
  });

  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(138, 120, 78);
  doc.text('Selamat menikmati pesanan Anda!', centerX, y, {
    align: 'center',
  });

  doc.save(`Resi-CoffeeDay-${shortOrderId.replace('#', '')}.pdf`);
}