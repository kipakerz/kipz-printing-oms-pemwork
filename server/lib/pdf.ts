import PDFDocument from "pdfkit";
import QRCode from "qrcode";

export interface PdfOrderData {
  orderNumber: string;
  product: string;
  spec: string;
  qty: number;
  price: number;
  fileUrl?: string | null;
  createdAt: Date | string;
  clientName: string;
  clientCompany: string;
  clientWhatsapp?: string | null;
  vendorName: string;
}

function formatIDR(n: number): string {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

function formatDateID(d: Date | string): string {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function renderPdfToBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    build(doc);
    doc.end();
  });
}

/** Generates Surat Perintah Kerja (SPK) PDF for Vendor with QR Code linking to design file */
export async function generateSpkPdf(order: PdfOrderData): Promise<Buffer> {
  const targetUrl = order.fileUrl || `https://kipzprinting.com/preview/${order.orderNumber}`;
  const qrBuffer = await QRCode.toBuffer(targetUrl, {
    type: "png",
    margin: 1,
    width: 240,
    color: { dark: "#1e3a8a", light: "#ffffff" },
  });

  return renderPdfToBuffer((doc) => {
    const pageWidth = doc.page.width - 80; // 40px left + 40px right

    // Header
    doc.font("Helvetica-Bold").fontSize(20).fillColor("#1e3a8a").text("KipzPrinting", 40, 40);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text("PERCETAKAN & OFFSET DIGITAL", 40, 65);

    doc
      .font("Helvetica-Bold")
      .fontSize(14)
      .fillColor("#2563eb")
      .text("SURAT PERINTAH KERJA (SPK)", 40, 40, { width: pageWidth, align: "right" });
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#0f172a")
      .text(`No. ${order.orderNumber}`, 40, 60, { width: pageWidth, align: "right" });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#64748b")
      .text(`Tanggal: ${formatDateID(order.createdAt)}`, 40, 75, { width: pageWidth, align: "right" });

    // Divider
    doc.moveTo(40, 96).lineTo(40 + pageWidth, 96).lineWidth(2).strokeColor("#2563eb").stroke();

    // Vendor & Order Meta Box
    doc.roundedRect(40, 112, pageWidth, 58, 6).fill("#f8fafc");
    const colW = pageWidth / 3;

    const metaItems = [
      { label: "MITRA VENDOR", value: order.vendorName },
      { label: "NOMOR ORDER", value: order.orderNumber },
      { label: "STATUS PERINTAH", value: "Siap Cetak / Produksi" },
    ];

    metaItems.forEach((item, idx) => {
      const x = 52 + idx * colW;
      doc.font("Helvetica").fontSize(8).fillColor("#64748b").text(item.label, x, 124, { width: colW - 16 });
      doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#0f172a").text(item.value, x, 138, { width: colW - 16 });
    });

    // Section Title
    doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#1e3a8a").text("SPESIFIKASI ITEM CETAK", 40, 192);
    doc.moveTo(40, 208).lineTo(40 + pageWidth, 208).lineWidth(1).strokeColor("#e2e8f0").stroke();

    // Table Header
    doc.rect(40, 218, pageWidth, 24).fill("#f1f5f9");
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#475569");
    doc.text("ITEM / PRODUK", 50, 226, { width: 140 });
    doc.text("SPESIFIKASI TEKNIS", 200, 226, { width: 230 });
    doc.text("KUANTITAS", 440, 226, { width: 105, align: "right" });

    // Table Row
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a").text(order.product, 50, 254, { width: 140 });
    doc.font("Helvetica").fontSize(9.5).fillColor("#1e293b").text(order.spec, 200, 254, { width: 230 });
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#0f172a")
      .text(`${order.qty.toLocaleString("id-ID")} pcs`, 440, 254, { width: 105, align: "right" });

    doc.moveTo(40, 294).lineTo(40 + pageWidth, 294).lineWidth(1).strokeColor("#e2e8f0").stroke();

    // QR Code Container
    doc
      .roundedRect(40, 316, pageWidth, 114, 8)
      .fillAndStroke("#eff6ff", "#bfdbfe");

    doc.image(qrBuffer, 54, 329, { width: 88, height: 88 });

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#1e40af")
      .text("QR File Desain / File Cetak Siap Print", 158, 332, { width: pageWidth - 134 });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#2563eb")
      .text(
        "Scan QR Code ini menggunakan kamera ponsel atau scanner barcode untuk langsung mengunduh file artwork beresolusi tinggi (PDF/TIFF/AI) yang siap dicetak.",
        158,
        352,
        { width: pageWidth - 134, lineGap: 2 },
      );
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor("#1d4ed8")
      .text(`Link File: ${targetUrl}`, 158, 392, { width: pageWidth - 134 });

    // Approval Signatures near bottom
    const signY = 670;
    doc.moveTo(40, signY - 16).lineTo(40 + pageWidth, signY - 16).lineWidth(1).strokeColor("#e2e8f0").stroke();

    doc.font("Helvetica").fontSize(8.5).fillColor("#64748b").text("Dikeluarkan Oleh (Kipz Admin),", 40, signY, {
      width: 180,
      align: "center",
    });
    doc.moveTo(60, signY + 56).lineTo(200, signY + 56).lineWidth(1).strokeColor("#94a3b8").stroke();
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a").text("( Production Control )", 40, signY + 62, {
      width: 180,
      align: "center",
    });

    const rightX = 40 + pageWidth - 180;
    doc.font("Helvetica").fontSize(8.5).fillColor("#64748b").text("Diterima Oleh Mitra Vendor,", rightX, signY, {
      width: 180,
      align: "center",
    });
    doc.moveTo(rightX + 20, signY + 56).lineTo(rightX + 160, signY + 56).lineWidth(1).strokeColor("#94a3b8").stroke();
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a").text(`( ${order.vendorName} )`, rightX, signY + 62, {
      width: 180,
      align: "center",
    });
  });
}

/**
 * Generates Client Invoice PDF.
 * Strict Privacy Rule: Vendor Name and Vendor Cost are NEVER included.
 */
export async function generateInvoicePdf(order: PdfOrderData): Promise<Buffer> {
  const unitPrice = order.qty > 0 ? Math.round(order.price / order.qty) : order.price;

  return renderPdfToBuffer((doc) => {
    const pageWidth = doc.page.width - 80;

    // Header
    doc.font("Helvetica-Bold").fontSize(22).fillColor("#0f172a").text("KipzPrinting", 40, 40);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text("Solusi Percetakan Profesional & Terpercaya", 40, 66);
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#64748b")
      .text("WhatsApp: +62 812-3456-7890 | Web: kipzprinting.com", 40, 79);

    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .fillColor("#0f172a")
      .text("INVOICE", 40, 40, { width: pageWidth, align: "right" });
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#2563eb")
      .text(`INV-${order.orderNumber}`, 40, 63, { width: pageWidth, align: "right" });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#64748b")
      .text(`Tanggal: ${formatDateID(order.createdAt)}`, 40, 79, { width: pageWidth, align: "right" });

    doc.moveTo(40, 102).lineTo(40 + pageWidth, 102).lineWidth(2).strokeColor("#0f172a").stroke();

    // Two-column billing & payment block
    const leftW = Math.floor(pageWidth * 0.56);
    const rightW = pageWidth - leftW - 16;
    const rightX = 40 + leftW + 16;

    doc.roundedRect(40, 118, leftW, 78, 6).fill("#f8fafc");
    doc.rect(40, 118, 4, 78).fill("#2563eb");
    doc.font("Helvetica-Bold").fontSize(8).fillColor("#64748b").text("DITAGIHKAN KEPADA (CLIENT):", 54, 128);
    doc.font("Helvetica-Bold").fontSize(11.5).fillColor("#0f172a").text(order.clientName, 54, 143);
    doc.font("Helvetica").fontSize(9.5).fillColor("#334155").text(order.clientCompany, 54, 159);
    if (order.clientWhatsapp) {
      doc.font("Helvetica").fontSize(8.5).fillColor("#64748b").text(`WhatsApp: ${order.clientWhatsapp}`, 54, 175);
    }

    doc.roundedRect(rightX, 118, rightW, 78, 6).fill("#f8fafc");
    doc.font("Helvetica-Bold").fontSize(8).fillColor("#64748b").text("INSTRUKSI PEMBAYARAN:", rightX + 12, 128);
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#0f172a").text("Bank BCA (Rekening Bisnis)", rightX + 12, 143);
    doc.font("Helvetica").fontSize(9).fillColor("#1e293b").text("No. Rek: 873-091-2831", rightX + 12, 159);
    doc.font("Helvetica").fontSize(9).fillColor("#1e293b").text("a.n. KipzPrinting Offset", rightX + 12, 174);

    // Table Header
    const tableY = 220;
    doc.roundedRect(40, tableY, pageWidth, 26, 4).fill("#0f172a");
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
    doc.text("DESKRIPSI ITEM", 50, tableY + 9, { width: 220 });
    doc.text("QTY", 275, tableY + 9, { width: 60, align: "right" });
    doc.text("HARGA SATUAN", 345, tableY + 9, { width: 95, align: "right" });
    doc.text("SUBTOTAL", 445, tableY + 9, { width: 100, align: "right" });

    // Table Row
    const rowY = tableY + 38;
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a").text(order.product, 50, rowY, { width: 220 });
    doc.font("Helvetica").fontSize(8.5).fillColor("#64748b").text(order.spec, 50, rowY + 15, { width: 220 });
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#0f172a").text(order.qty.toLocaleString("id-ID"), 275, rowY, {
      width: 60,
      align: "right",
    });
    doc.font("Helvetica").fontSize(9.5).fillColor("#1e293b").text(formatIDR(unitPrice), 345, rowY, {
      width: 95,
      align: "right",
    });
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#0f172a").text(formatIDR(order.price), 445, rowY, {
      width: 100,
      align: "right",
    });

    doc.moveTo(40, rowY + 46).lineTo(40 + pageWidth, rowY + 46).lineWidth(1).strokeColor("#e2e8f0").stroke();

    // Summary Box
    const sumW = 240;
    const sumX = 40 + pageWidth - sumW;
    const sumY = rowY + 64;
    doc.roundedRect(sumX, sumY, sumW, 88, 6).fill("#f8fafc");

    doc.font("Helvetica").fontSize(9).fillColor("#64748b").text("Subtotal Penjualan", sumX + 12, sumY + 12);
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#0f172a")
      .text(formatIDR(order.price), sumX + 12, sumY + 12, { width: sumW - 24, align: "right" });

    doc.font("Helvetica").fontSize(9).fillColor("#64748b").text("Pajak (PPN 0%)", sumX + 12, sumY + 30);
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#0f172a")
      .text("Rp 0", sumX + 12, sumY + 30, { width: sumW - 24, align: "right" });

    doc.moveTo(sumX + 12, sumY + 49).lineTo(sumX + sumW - 12, sumY + 49).lineWidth(1).strokeColor("#cbd5e1").stroke();

    doc.font("Helvetica-Bold").fontSize(11).fillColor("#0f172a").text("Total Tagihan", sumX + 12, sumY + 59);
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("#2563eb")
      .text(formatIDR(order.price), sumX + 12, sumY + 58, { width: sumW - 24, align: "right" });

    // Notes Box
    const noteY = sumY + 114;
    doc.roundedRect(40, noteY, pageWidth, 60, 6).fillAndStroke("#fffbeb", "#fde68a");
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#b45309").text("CATATAN PENTING:", 52, noteY + 10);
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#92400e")
      .text(`1. Harap sertakan nomor invoice INV-${order.orderNumber} pada berita transfer.`, 52, noteY + 25);
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#92400e")
      .text("2. Bukti pembayaran dapat dikonfirmasikan melalui WhatsApp Admin KipzPrinting.", 52, noteY + 39);

    // Footer
    const footY = 740;
    doc.moveTo(40, footY - 12).lineTo(40 + pageWidth, footY - 12).lineWidth(1).strokeColor("#e2e8f0").stroke();
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#94a3b8")
      .text("Terima kasih atas kepercayaan Anda bermitra cetak dengan KipzPrinting.", 40, footY);
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#94a3b8")
      .text("Halaman 1 dari 1", 40, footY, { width: pageWidth, align: "right" });
  });
}
