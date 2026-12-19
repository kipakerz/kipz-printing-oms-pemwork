import { Router } from "express";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "../lib/prisma";
import { requireAuth, requireRole } from "../lib/auth";
import {
  addFallbackCashflow,
  deleteFallbackCashflow,
  getFallbackCashflows,
} from "../lib/fallback-data";

const router = Router();

const createCashflowSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  description: z.string().trim().min(1, "Keterangan transaksi wajib diisi"),
});

function summarize(items: Array<{ type: string; amount: number }>) {
  let income = 0;
  let expense = 0;
  for (const item of items) {
    if (item.type === "INCOME") income += item.amount;
    else expense += item.amount;
  }
  return { income, expense, balance: income - expense };
}

router.get("/", requireAuth, requireRole("ADMIN"), async (_req, res) => {
  if (isDatabaseConfigured()) {
    try {
      const list = await prisma.cashflow.findMany({
        orderBy: { createdAt: "desc" },
      });
      const cashflows = list.map((c) => ({
        id: c.id,
        type: c.type,
        amount: Number(c.amount),
        description: c.description,
        createdAt: c.createdAt.toISOString(),
      }));
      res.json({ cashflows, summary: summarize(cashflows), source: "neon" });
      return;
    } catch (err: unknown) {
      console.warn("[GET /api/cashflows] DB failed, using fallback:", (err as Error).message);
    }
  }

  const fallback = getFallbackCashflows();
  res.json({ cashflows: fallback, summary: summarize(fallback), source: "demo" });
});

router.post("/", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const parsed = createCashflowSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Data arus kas tidak valid" });
    return;
  }

  const data = parsed.data;
  if (isDatabaseConfigured()) {
    try {
      const created = await prisma.cashflow.create({
        data: {
          type: data.type,
          amount: data.amount,
          description: data.description,
        },
      });
      res.status(201).json({
        success: true,
        cashflow: {
          id: created.id,
          type: created.type,
          amount: Number(created.amount),
          description: created.description,
          createdAt: created.createdAt.toISOString(),
        },
      });
      return;
    } catch (err: unknown) {
      console.warn("[POST /api/cashflows] DB failed, falling back:", (err as Error).message);
    }
  }

  const fb = addFallbackCashflow(data);
  res.status(201).json({ success: true, cashflow: fb });
});

router.delete("/:id", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const id = String(req.params.id || "");
  if (isDatabaseConfigured()) {
    try {
      await prisma.cashflow.delete({ where: { id } });
      res.json({ success: true });
      return;
    } catch (err: unknown) {
      console.warn("[DELETE /api/cashflows/:id] DB failed:", (err as Error).message);
    }
  }

  if (!deleteFallbackCashflow(id)) {
    res.status(404).json({ error: "Transaksi tidak ditemukan" });
    return;
  }
  res.json({ success: true });
});

export default router;
