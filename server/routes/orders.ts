import { Router } from "express";
import { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "../lib/prisma";
import { requireAuth, requireRole } from "../lib/auth";
import { sendWhatsAppNotification } from "../lib/whatsapp";
import {
  addFallbackOrder,
  deleteFallbackOrder,
  getFallbackOrderById,
  getFallbackOrders,
  updateFallbackOrderStatus,
} from "../lib/fallback-data";

const router = Router();

export interface OrderDto {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt?: string;
  clientId: string;
  client: string;
  clientCompany: string;
  clientWhatsapp: string | null;
  vendorId: string;
  vendor: string;
  product: string;
  specs: string;
  qty: number;
  total: number;
  vendorCost: number;
  fileUrl: string | null;
  resiNumber: string | null;
  status: OrderStatus;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrderToDto(raw: any): OrderDto {
  return {
    id: raw.id,
    orderNumber: raw.orderNumber || raw.id,
    createdAt:
      typeof raw.createdAt === "string"
        ? raw.createdAt
        : raw.createdAt?.toISOString() || new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : raw.updatedAt?.toISOString(),
    clientId: raw.clientId,
    client: raw.client?.name || raw.clientName || "Client Kipz",
    clientCompany: raw.client?.company || raw.clientCompany || "-",
    clientWhatsapp: raw.client?.whatsapp || raw.clientWhatsapp || null,
    vendorId: raw.vendorId,
    vendor: raw.vendor?.name || raw.vendorName || "Mitra Vendor",
    product: raw.product || "Item Cetak",
    specs: raw.spec || raw.specs || "-",
    qty: Number(raw.qty) || 1,
    total: Number(raw.price) || 0,
    vendorCost: Number(raw.vendorCost) || 0,
    fileUrl: raw.fileUrl || null,
    resiNumber: raw.resiNumber || null,
    status: raw.status as OrderStatus,
  };
}

const createOrderSchema = z.object({
  clientId: z.string().min(1, "Client wajib dipilih"),
  vendorId: z.string().min(1, "Vendor wajib dipilih"),
  product: z.string().min(1, "Nama produk wajib diisi"),
  spec: z.string().min(1, "Spesifikasi cetak wajib diisi"),
  qty: z.coerce.number().int().min(1, "Kuantitas minimal 1"),
  price: z.coerce.number().min(0, "Harga jual tidak valid"),
  vendorCost: z.coerce.number().min(0).optional().default(0),
  fileUrl: z.string().trim().optional().nullable(),
});

const updateStatusSchema = z.object({
  status: z.enum(["PENDING", "PROSES_CETAK", "DALAM_PENGIRIMAN", "SELESAI"]),
  resiNumber: z.string().trim().optional().nullable(),
});

router.get("/", requireAuth, async (req, res) => {
  const statusFilter = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "ALL";
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const dateFilter = typeof req.query.date === "string" ? req.query.date.trim() : "";

  let orders: OrderDto[] = [];
  let source: "neon" | "demo" = "demo";

  if (isDatabaseConfigured()) {
    try {
      const list = await prisma.order.findMany({
        include: { client: true, vendor: true },
        orderBy: { createdAt: "desc" },
      });
      orders = list.map(mapOrderToDto);
      source = "neon";
    } catch (err: unknown) {
      console.warn("[GET /api/orders] DB unavailable, using fallback:", (err as Error).message);
      orders = getFallbackOrders().map(mapOrderToDto);
    }
  } else {
    orders = getFallbackOrders().map(mapOrderToDto);
  }

  const filtered = orders.filter((o) => {
    if (statusFilter && statusFilter !== "ALL" && o.status !== statusFilter) return false;
    if (dateFilter && o.createdAt.slice(0, 10) !== dateFilter) return false;
    if (!q) return true;
    return [o.orderNumber, o.id, o.client, o.clientCompany, o.vendor, o.product, o.specs, o.resiNumber || ""].some(
      (v) => v.toLowerCase().includes(q),
    );
  });

  res.json({ orders: filtered, totalAll: orders.length, source });
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = String(req.params.id || "");
  if (isDatabaseConfigured()) {
    try {
      const item = await prisma.order.findFirst({
        where: { OR: [{ id }, { orderNumber: id }] },
        include: { client: true, vendor: true },
      });
      if (item) {
        res.json({ order: mapOrderToDto(item) });
        return;
      }
    } catch (err: unknown) {
      console.warn("[GET /api/orders/:id] DB failed:", (err as Error).message);
    }
  }

  const fb = getFallbackOrderById(id);
  if (!fb) {
    res.status(404).json({ error: "Order tidak ditemukan" });
    return;
  }
  res.json({ order: mapOrderToDto(fb) });
});

router.post("/", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data order tidak valid" });
    return;
  }

  const data = parsed.data;

  if (isDatabaseConfigured()) {
    try {
      const now = new Date();
      const totalCount = await prisma.order.count();
      const suffix = String(totalCount + 1).padStart(3, "0");
      const orderNumber = `KP-${now.toISOString().slice(2, 4)}${now.toISOString().slice(5, 7)}-${suffix}`;

      const created = await prisma.order.create({
        data: {
          orderNumber,
          clientId: data.clientId,
          vendorId: data.vendorId,
          product: data.product,
          spec: data.spec,
          qty: data.qty,
          price: data.price,
          vendorCost: data.vendorCost || 0,
          fileUrl: data.fileUrl || null,
          status: OrderStatus.PENDING,
        },
        include: { client: true, vendor: true },
      });

      res.status(201).json({ success: true, order: mapOrderToDto(created) });
      return;
    } catch (err: unknown) {
      console.warn("[POST /api/orders] DB create failed, falling back:", (err as Error).message);
    }
  }

  const fallbackCreated = addFallbackOrder({
    clientId: data.clientId,
    vendorId: data.vendorId,
    product: data.product,
    spec: data.spec,
    qty: data.qty,
    price: data.price,
    vendorCost: data.vendorCost,
    fileUrl: data.fileUrl,
  });

  res.status(201).json({ success: true, order: mapOrderToDto(fallbackCreated) });
});

router.patch("/:id/status", requireAuth, async (req, res) => {
  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Status order tidak valid" });
    return;
  }

  const id = String(req.params.id || "");
  const { status, resiNumber } = parsed.data;
  let updated: OrderDto | null = null;

  if (isDatabaseConfigured()) {
    try {
      const target = await prisma.order.findFirst({
        where: { OR: [{ id }, { orderNumber: id }] },
      });
      if (target) {
        const resDb = await prisma.order.update({
          where: { id: target.id },
          data: {
            status,
            ...(resiNumber ? { resiNumber } : {}),
          },
          include: { client: true, vendor: true },
        });
        updated = mapOrderToDto(resDb);
      }
    } catch (err: unknown) {
      console.warn("[PATCH /api/orders/:id/status] DB failed, trying fallback:", (err as Error).message);
    }
  }

  if (!updated) {
    const fbUpdated = updateFallbackOrderStatus(id, status, resiNumber || undefined);
    if (fbUpdated) {
      updated = mapOrderToDto(fbUpdated);
    }
  }

  if (!updated) {
    res.status(404).json({ error: "Order tidak ditemukan" });
    return;
  }

  let whatsappNotice = "";
  if (status === "PROSES_CETAK") {
    const msg = `Halo ${updated.client}, pesanan ${updated.product} Anda sedang diproses.`;
    const wa = await sendWhatsAppNotification(updated.clientWhatsapp, msg);
    whatsappNotice = wa.message || "";
  } else if (status === "DALAM_PENGIRIMAN") {
    const resi = resiNumber || updated.resiNumber || "-";
    const msg = `Pesanan Anda sedang dikirim. Resi: ${resi}.`;
    const wa = await sendWhatsAppNotification(updated.clientWhatsapp, msg);
    whatsappNotice = wa.message || "";
  }

  res.json({ success: true, order: updated, whatsappNotice });
});

router.delete("/:id", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const id = String(req.params.id || "");

  if (isDatabaseConfigured()) {
    try {
      await prisma.order.delete({ where: { id } });
      res.json({ success: true });
      return;
    } catch (err: unknown) {
      console.warn("[DELETE /api/orders/:id] DB failed, checking fallback:", (err as Error).message);
    }
  }

  const deleted = deleteFallbackOrder(id);
  if (!deleted) {
    res.status(404).json({ error: "Order tidak ditemukan" });
    return;
  }
  res.json({ success: true });
});

export default router;
