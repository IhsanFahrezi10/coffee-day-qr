import { jsPDF } from 'jspdf';
import { Order } from '@/types';

const formatPrice = (price: number) =>
  new Intl.NumberFormat('id-ID').format(price);

export function downloadReceiptPdf(order: Order) {
  const hasNotes = Boolean(order.notes && order.notes.trim().length > 0);
  const pageWidth = 80;
  const pageHeight = Math.max(
    130,
    78 + (hasNotes ? 8 : 0) + order.items.length * 10 + 34
  );

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageWidth, pageHeight],
  });

  const centerX = pageWidth / 2;
  const leftX = 6;
  const rightX = pageWidth - 6;

  // 1. Logo Vektor Coffee Day
  doc.setFillColor(59, 59, 26);
  doc.roundedRect(centerX - 6.5, 7, 13, 13, 3, 3, 'F');

  doc.setDrawColor(231, 239, 199);
  doc.setLineWidth(0.7);
  doc.roundedRect(centerX - 3.2, 12.2, 5.6, 4.6, 1, 1, 'S');
  doc.line(centerX + 2.4, 13.2, centerX + 3.8, 13.2);
  doc.line(centerX + 3.8, 13.2, centerX + 3.8, 15.5);
  doc.line(centerX + 2.4, 15.5, centerX + 3.8, 15.5);
  doc.line(centerX - 1.5, 9.6, centerX - 1.5, 11);
  doc.line(centerX + 0.5, 9.2, centerX + 0.5, 11);

  // 2. Nama Cafe
  doc.setTextColor(59, 59, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('COFFEE DAY.', centerX, 25.5, { align: 'center' });

  doc.setTextColor(138, 120, 78);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Freshly Brewed • Self-Order Receipt', centerX, 29.5, {
    align: 'center',
  });

  const drawDashedLine = (yPos: number) => {
    doc.setDrawColor(174, 200, 164);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(leftX, yPos, rightX, yPos);
    doc.setLineDashPattern([], 0);
  };

  drawDashedLine(33.5);

  // 3. Info Pesanan, Meja, Pemesan & Catatan
  let y = 38.5;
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