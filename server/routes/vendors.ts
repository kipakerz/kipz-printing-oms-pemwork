import { Router } from "express";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "../lib/prisma";
import { requireAuth, requireRole } from "../lib/auth";
import { addFallbackVendor, deleteFallbackVendor, getFallbackVendors } from "../lib/fallback-data";

const router = Router();

const createVendorSchema = z.object({
  name: z.string().trim().min(1, "Nama vendor wajib diisi"),
  specialty: z.string().trim().min(1, "Spesialisasi wajib diisi"),
});

router.get("/", requireAuth, requireRole("ADMIN"), async (_req, res) => {
  if (isDatabaseConfigured()) {
    try {
      const list = await prisma.vendor.findMany({
        include: { orders: { select: { price: true, status: true } } },
        orderBy: { createdAt: "desc" },
      });
      const vendors = list.map((v) => {
        let activeOrders = 0;
        let doneOrders = 0;
        let totalValue = 0;
        for (const o of v.orders) {
          totalValue += Number(o.price) || 0;
          if (o.status === "SELESAI") doneOrders++;
          else activeOrders++;
        }
        return {
          id: v.id,
          name: v.name,
          specialty: v.specialty,
          activeOrders,
          doneOrders,
          totalValue,
        };
      });
      res.json({ vendors, source: "neon" });
      return;
    } catch (err: unknown) {
      console.warn("[GET /api/vendors] DB failed, using fallback:", (err as Error).message);
    }
  }

  res.json({ vendors: getFallbackVendors(), source: "demo" });
});

router.post("/", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const parsed = createVendorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data vendor tidak valid" });
    return;
  }

  const data = parsed.data;
  if (isDatabaseConfigured()) {
    try {
      const created = await prisma.vendor.create({
        data: {
          name: data.name,
          specialty: data.specialty,
        },
      });
      res.status(201).json({
        success: true,
        vendor: {
          id: created.id,
          name: created.name,
          specialty: created.specialty,
          activeOrders: 0,
          doneOrders: 0,
          totalValue: 0,
        },
      });
      return;
    } catch (err: unknown) {
      console.warn("[POST /api/vendors] DB failed, falling back:", (err as Error).message);
    }
  }

  const fb = addFallbackVendor(data);
  res.status(201).json({ success: true, vendor: fb });
});

router.delete("/:id", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const id = String(req.params.id || "");
  if (isDatabaseConfigured()) {
    try {
      await prisma.vendor.delete({ where: { id } });
      res.json({ success: true });
      return;
    } catch (err: unknown) {
      console.warn("[DELETE /api/vendors/:id] DB failed:", (err as Error).message);
    }
  }

  if (!deleteFallbackVendor(id)) {
    res.status(404).json({ error: "Vendor tidak ditemukan" });
    return;
  }
  res.json({ success: true });
});

export default router;
