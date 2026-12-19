import { Router } from "express";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "../lib/prisma";
import { requireAuth, requireRole } from "../lib/auth";
import { addFallbackClient, deleteFallbackClient, getFallbackClients } from "../lib/fallback-data";

const router = Router();

const createClientSchema = z.object({
  name: z.string().trim().min(1, "Nama client wajib diisi"),
  company: z.string().trim().min(1, "Nama perusahaan wajib diisi"),
  whatsapp: z.string().trim().optional().nullable(),
});

router.get("/", requireAuth, requireRole("ADMIN"), async (_req, res) => {
  if (isDatabaseConfigured()) {
    try {
      const list = await prisma.client.findMany({
        include: { orders: { select: { price: true } } },
        orderBy: { createdAt: "desc" },
      });
      const clients = list.map((c) => ({
        id: c.id,
        name: c.name,
        company: c.company,
        whatsapp: c.whatsapp,
        ordersCount: c.orders.length,
        totalSpent: c.orders.reduce((sum, o) => sum + (Number(o.price) || 0), 0),
      }));
      res.json({ clients, source: "neon" });
      return;
    } catch (err: unknown) {
      console.warn("[GET /api/clients] DB failed, using fallback:", (err as Error).message);
    }
  }

  res.json({ clients: getFallbackClients(), source: "demo" });
});

router.post("/", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const parsed = createClientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data client tidak valid" });
    return;
  }

  const data = parsed.data;
  if (isDatabaseConfigured()) {
    try {
      const created = await prisma.client.create({
        data: {
          name: data.name,
          company: data.company,
          whatsapp: data.whatsapp || null,
        },
      });
      res.status(201).json({
        success: true,
        client: {
          id: created.id,
          name: created.name,
          company: created.company,
          whatsapp: created.whatsapp,
          ordersCount: 0,
          totalSpent: 0,
        },
      });
      return;
    } catch (err: unknown) {
      console.warn("[POST /api/clients] DB failed, falling back:", (err as Error).message);
    }
  }

  const fb = addFallbackClient(data);
  res.status(201).json({ success: true, client: fb });
});

router.delete("/:id", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const id = String(req.params.id || "");
  if (isDatabaseConfigured()) {
    try {
      await prisma.client.delete({ where: { id } });
      res.json({ success: true });
      return;
    } catch (err: unknown) {
      console.warn("[DELETE /api/clients/:id] DB failed:", (err as Error).message);
    }
  }

  if (!deleteFallbackClient(id)) {
    res.status(404).json({ error: "Client tidak ditemukan" });
    return;
  }
  res.json({ success: true });
});

export default router;
