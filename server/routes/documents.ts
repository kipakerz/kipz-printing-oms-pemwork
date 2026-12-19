import { Router } from "express";
import QRCode from "qrcode";
import { prisma, isDatabaseConfigured } from "../lib/prisma";
import { type AuthedRequest, requireAuth } from "../lib/auth";
import { generateInvoicePdf, generateSpkPdf, type PdfOrderData } from "../lib/pdf";
import { getFallbackOrderById } from "../lib/fallback-data";

const router = Router();

async function resolveOrderForDoc(id: string): Promise<PdfOrderData | null> {
  if (isDatabaseConfigured()) {
    try {
      const dbOrder = await prisma.order.findFirst({
        where: { OR: [{ id }, { orderNumber: id }] },
        include: { client: true, vendor: true },
      });
      if (dbOrder) {
        return {
          orderNumber: dbOrder.orderNumber,
          product: dbOrder.product || "Item Cetak",
          spec: dbOrder.spec,
          qty: dbOrder.qty,
          price: dbOrder.price,
          fileUrl: dbOrder.fileUrl,
          createdAt: dbOrder.createdAt,
          clientName: dbOrder.client?.name || "Client Kipz",
          clientCompany: dbOrder.client?.company || "-",
          clientWhatsapp: dbOrder.client?.whatsapp || null,
          vendorName: dbOrder.vendor?.name || "Mitra Vendor",
        };
      }
    } catch (err: unknown) {
      console.warn("[Documents] Prisma fetch failed, checking fallback:", (err as Error).message);
    }
  }

  const fb = getFallbackOrderById(id);
  if (!fb) return null;
  return {
    orderNumber: fb.orderNumber,
    product: fb.product,
    spec: fb.spec,
    qty: fb.qty,
    price: fb.price,
    fileUrl: fb.fileUrl,
    createdAt: fb.createdAt,
    clientName: fb.clientName,
    clientCompany: fb.clientCompany,
    clientWhatsapp: fb.clientWhatsapp,
    vendorName: fb.vendorName,
  };
}

router.get("/pdf/:type/:id", requireAuth, async (req: AuthedRequest, res) => {
  const docType = String(req.params.type || "").toLowerCase();
  const id = String(req.params.id || "");
  const isDownload = req.query.download === "1";

  if (docType !== "spk" && docType !== "invoice") {
    res.status(400).json({ error: "Tipe dokumen tidak valid. Gunakan 'spk' atau 'invoice'." });
    return;
  }

  // Kepala Produksi can only access SPK, not financial Invoices
  if (docType === "invoice" && req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Invoice hanya dapat diakses oleh Admin." });
    return;
  }

  const orderData = await resolveOrderForDoc(id);
  if (!orderData) {
    res.status(404).json({ error: "Order tidak ditemukan." });
    return;
  }

  try {
    const pdfBuffer =
      docType === "spk" ? await generateSpkPdf(orderData) : await generateInvoicePdf(orderData);
    const fileName = `${docType === "spk" ? "SPK" : "Invoice"}-${orderData.orderNumber}.pdf`;
    const disposition = isDownload
      ? `attachment; filename="${fileName}"`
      : `inline; filename="${fileName}"`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", disposition);
    res.setHeader("Cache-Control", "no-store");
    res.send(pdfBuffer);
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[PDF API Error]:", error);
    res.status(500).json({ error: "Gagal membuat dokumen PDF", details: error.message });
  }
});

router.get("/qr/:id", requireAuth, async (req, res) => {
  const orderData = await resolveOrderForDoc(String(req.params.id || ""));
  if (!orderData) {
    res.status(404).json({ error: "Order tidak ditemukan." });
    return;
  }

  const targetUrl = orderData.fileUrl || `https://kipzprinting.com/preview/${orderData.orderNumber}`;
  try {
    const svg = await QRCode.toString(targetUrl, {
      type: "svg",
      margin: 1,
      width: 220,
      color: { dark: "#1e3a8a", light: "#ffffff" },
    });
    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "no-store");
    res.send(svg);
  } catch (err: unknown) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
