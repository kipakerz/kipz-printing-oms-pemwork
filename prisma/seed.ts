import "dotenv/config";
import { PrismaClient, Role, OrderStatus, CashflowType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding KipzPrinting database (Neon PostgreSQL)...");

  // 1. Seed Users
  const hashedPasswordAdmin = await bcrypt.hash("admin123", 10);
  const hashedPasswordProduksi = await bcrypt.hash("produksi123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@kipzprinting.com" },
    update: {},
    create: {
      name: "Administrator Kipz",
      email: "admin@kipzprinting.com",
      password: hashedPasswordAdmin,
      role: Role.ADMIN,
    },
  });

  const produksi = await prisma.user.upsert({
    where: { email: "produksi@kipzprinting.com" },
    update: {},
    create: {
      name: "Kepala Produksi Kipz",
      email: "produksi@kipzprinting.com",
      password: hashedPasswordProduksi,
      role: Role.PRODUKSI,
    },
  });

  console.log(`Users seeded: Admin (${admin.email}), Produksi (${produksi.email})`);

  // 2. Seed Vendors
  const vendorSinar = await prisma.vendor.upsert({
    where: { id: "vd_001" },
    update: {},
    create: {
      id: "vd_001",
      name: "Sinar Offset",
      specialty: "Brosur, Kalender, Box Kemasan",
    },
  });

  const vendorPrima = await prisma.vendor.upsert({
    where: { id: "vd_002" },
    update: {},
    create: {
      id: "vd_002",
      name: "Prima Digital",
      specialty: "Kartu Nama, Hang Tag, Map Perusahaan",
    },
  });

  const vendorMega = await prisma.vendor.upsert({
    where: { id: "vd_003" },
    update: {},
    create: {
      id: "vd_003",
      name: "MegaPrint",
      specialty: "Spanduk, X-Banner, Baliho Outdoor",
    },
  });

  console.log("Vendors seeded: Sinar Offset, Prima Digital, MegaPrint");

  // 3. Seed Clients
  const clientKopi = await prisma.client.upsert({
    where: { id: "cl_001" },
    update: {},
    create: {
      id: "cl_001",
      name: "Rina Kartika",
      company: "Kopi Senja",
      whatsapp: "081234567801",
    },
  });

  const clientMaju = await prisma.client.upsert({
    where: { id: "cl_002" },
    update: {},
    create: {
      id: "cl_002",
      name: "Budi Santoso",
      company: "CV Maju Jaya",
      whatsapp: "081234567802",
    },
  });

  const clientBloom = await prisma.client.upsert({
    where: { id: "cl_003" },
    update: {},
    create: {
      id: "cl_003",
      name: "Dewi Anggraini",
      company: "Bloom Florist",
      whatsapp: "081234567803",
    },
  });

  const clientGym = await prisma.client.upsert({
    where: { id: "cl_004" },
    update: {},
    create: {
      id: "cl_004",
      name: "Andi Pratama",
      company: "Gym Nusantara",
      whatsapp: "081234567804",
    },
  });

  const clientBatik = await prisma.client.upsert({
    where: { id: "cl_005" },
    update: {},
    create: {
      id: "cl_005",
      name: "Sari Wulandari",
      company: "Rumah Batik Sari",
      whatsapp: "081234567805",
    },
  });

  console.log("Clients seeded: 5 clients");

  // 4. Seed Initial Orders
  await prisma.order.upsert({
    where: { orderNumber: "KP-2611-001" },
    update: {},
    create: {
      orderNumber: "KP-2611-001",
      clientId: clientKopi.id,
      vendorId: vendorSinar.id,
      product: "Brosur A5",
      spec: "Art Paper 150gsm · 2 sisi · Laminasi doff",
      qty: 1000,
      price: 1850000,
      vendorCost: 1100000,
      fileUrl: "https://files.kipzprinting.com/designs/brosur-kopi-senja.pdf",
      status: OrderStatus.PENDING,
    },
  });

  await prisma.order.upsert({
    where: { orderNumber: "KP-2611-002" },
    update: {},
    create: {
      orderNumber: "KP-2611-002",
      clientId: clientMaju.id,
      vendorId: vendorPrima.id,
      product: "Kartu Nama",
      spec: "Ivory 260gsm · Spot UV · 5 box",
      qty: 500,
      price: 425000,
      vendorCost: 250000,
      fileUrl: "https://files.kipzprinting.com/designs/kartunama-maju-jaya.pdf",
      status: OrderStatus.PROSES_CETAK,
    },
  });

  await prisma.order.upsert({
    where: { orderNumber: "KP-2611-003" },
    update: {},
    create: {
      orderNumber: "KP-2611-003",
      clientId: clientBloom.id,
      vendorId: vendorSinar.id,
      product: "Stiker Label",
      spec: "Vinyl Chromo · Die-cut bulat 5cm",
      qty: 2000,
      price: 960000,
      vendorCost: 600000,
      fileUrl: "https://files.kipzprinting.com/designs/stiker-bloom.pdf",
      status: OrderStatus.PROSES_CETAK,
    },
  });

  await prisma.order.upsert({
    where: { orderNumber: "KP-2611-004" },
    update: {},
    create: {
      orderNumber: "KP-2611-004",
      clientId: clientGym.id,
      vendorId: vendorMega.id,
      product: "Spanduk Flexi",
      spec: "Flexi 340gsm · 3x1 m · Mata ayam",
      qty: 6,
      price: 780000,
      vendorCost: 450000,
      fileUrl: "https://files.kipzprinting.com/designs/spanduk-gym.pdf",
      resiNumber: "JNE-88291039",
      status: OrderStatus.DALAM_PENGIRIMAN,
    },
  });

  await prisma.order.upsert({
    where: { orderNumber: "KP-2611-005" },
    update: {},
    create: {
      orderNumber: "KP-2611-005",
      clientId: clientBatik.id,
      vendorId: vendorPrima.id,
      product: "Hang Tag",
      spec: "Kraft 300gsm · Tali rami · Lubang 5mm",
      qty: 1500,
      price: 1125000,
      vendorCost: 700000,
      fileUrl: "https://files.kipzprinting.com/designs/hangtag-batik.pdf",
      resiNumber: "SICEPAT-0019283",
      status: OrderStatus.SELESAI,
    },
  });

  // 5. Seed Initial Cashflows (only if empty)
  const cfCount = await prisma.cashflow.count();
  if (cfCount === 0) {
    await prisma.cashflow.createMany({
      data: [
        {
          type: CashflowType.INCOME,
          amount: 1125000,
          description: "Pelunasan KP-2611-005 · Rumah Batik Sari",
        },
        {
          type: CashflowType.EXPENSE,
          amount: 1100000,
          description: "Bayar vendor Sinar Offset · KP-2611-001",
        },
        {
          type: CashflowType.INCOME,
          amount: 1850000,
          description: "DP & Pelunasan KP-2611-001 · Kopi Senja",
        },
        {
          type: CashflowType.EXPENSE,
          amount: 185000,
          description: "Ongkir kurir JNE & SiCepat",
        },
        {
          type: CashflowType.INCOME,
          amount: 960000,
          description: "Pembayaran KP-2611-003 · Bloom Florist",
        },
      ],
    });
  }

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
