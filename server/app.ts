import express, { type Request, type Response, type NextFunction } from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth";
import ordersRoutes from "./routes/orders";
import clientsRoutes from "./routes/clients";
import vendorsRoutes from "./routes/vendors";
import cashflowsRoutes from "./routes/cashflows";
import documentsRoutes from "./routes/documents";
import { prisma, isDatabaseConfigured } from "./lib/prisma";

const app = express();

app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health & Database connectivity check
app.get("/api/health", async (_req, res) => {
  let database: "neon_connected" | "fallback_demo" | "connection_error" = "fallback_demo";
  let dbMessage = "Mode Demo (DATABASE_URL Neon belum dikonfigurasi)";

  if (isDatabaseConfigured()) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "neon_connected";
      dbMessage = "Terhubung ke Neon PostgreSQL";
    } catch (err: unknown) {
      database = "connection_error";
      dbMessage = `Gagal koneksi DB (fallback aktif): ${(err as Error).message}`;
    }
  }

  res.json({
    ok: true,
    app: "KipzPrinting OMS",
    stack: "HTML + jQuery + AJAX + Express (Vercel Serverless) + Prisma (Neon PostgreSQL)",
    database,
    dbMessage,
    timestamp: new Date().toISOString(),
  });
});

// REST API routes consumed by jQuery $.ajax
app.use("/api/auth", authRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/clients", clientsRoutes);
app.use("/api/vendors", vendorsRoutes);
app.use("/api/cashflows", cashflowsRoutes);
app.use("/api", documentsRoutes);

// 404 for unknown API paths
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "Endpoint API tidak ditemukan" });
});

// Global JSON error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[API Unhandled Error]:", err);
  res.status(500).json({ error: "Terjadi kesalahan internal server", details: err.message });
});

export default app;
