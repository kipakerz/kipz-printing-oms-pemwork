import "dotenv/config";
import path from "path";
import express from "express";
import app from "./app";

const PORT = Number(process.env.PORT) || 3000;
const publicDir = path.join(__dirname, "..", "public");

// Serve static HTML, CSS, JS, and vendor assets
app.use(express.static(publicDir, { extensions: ["html"] }));

// Clean URL routes matching vercel.json rewrites
app.get("/login", (_req, res) => {
  res.sendFile(path.join(publicDir, "login.html"));
});

app.get("/produksi", (_req, res) => {
  res.sendFile(path.join(publicDir, "produksi.html"));
});

const adminRoutes = [
  "/",
  "/admin",
  "/orders",
  "/client",
  "/vendor",
  "/pengiriman",
  "/laporan",
  "/katalog-produk",
  "/arus-kas",
];

adminRoutes.forEach((route) => {
  app.get(route, (_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
});

app.listen(PORT, () => {
  console.log(`\n  KipzPrinting OMS (jQuery + AJAX + Neon PostgreSQL)`);
  console.log(`  Local server running at: http://localhost:${PORT}`);
  console.log(`  Login page:              http://localhost:${PORT}/login`);
  console.log(`  Produksi page:           http://localhost:${PORT}/produksi\n`);
});
