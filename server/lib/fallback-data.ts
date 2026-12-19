import type { CashflowType, OrderStatus } from "@prisma/client";

export interface FallbackClient {
  id: string;
  name: string;
  company: string;
  whatsapp: string | null;
}

export interface FallbackVendor {
  id: string;
  name: string;
  specialty: string;
}

export interface FallbackOrder {
  id: string;
  orderNumber: string;
  clientId: string;
  clientName: string;
  clientCompany: string;
  clientWhatsapp: string | null;
  vendorId: string;
  vendorName: string;
  product: string;
  spec: string;
  qty: number;
  price: number;
  vendorCost: number;
  fileUrl: string | null;
  resiNumber: string | null;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FallbackCashflow {
  id: string;
  type: CashflowType;
  amount: number;
  description: string;
  createdAt: string;
}

const INITIAL_CLIENTS: FallbackClient[] = [
  { id: "cl_001", name: "Rina Kartika", company: "Kopi Senja", whatsapp: "081234567801" },
  { id: "cl_002", name: "Budi Santoso", company: "CV Maju Jaya", whatsapp: "081234567802" },
  { id: "cl_003", name: "Dewi Anggraini", company: "Bloom Florist", whatsapp: "081234567803" },
  { id: "cl_004", name: "Andi Pratama", company: "Gym Nusantara", whatsapp: "081234567804" },
  { id: "cl_005", name: "Sari Wulandari", company: "Rumah Batik Sari", whatsapp: "081234567805" },
];

const INITIAL_VENDORS: FallbackVendor[] = [
  { id: "vd_001", name: "Sinar Offset", specialty: "Brosur, Kalender, Box Kemasan" },
  { id: "vd_002", name: "Prima Digital", specialty: "Kartu Nama, Hang Tag, Map Perusahaan" },
  { id: "vd_003", name: "MegaPrint", specialty: "Spanduk, X-Banner, Baliho Outdoor" },
];

const INITIAL_ORDERS: FallbackOrder[] = [
  {
    id: "ord_001",
    orderNumber: "KP-2611-001",
    clientId: "cl_001",
    clientName: "Rina Kartika",
    clientCompany: "Kopi Senja",
    clientWhatsapp: "081234567801",
    vendorId: "vd_001",
    vendorName: "Sinar Offset",
    product: "Brosur A5",
    spec: "Art Paper 150gsm · 2 sisi · Laminasi doff",
    qty: 1000,
    price: 1850000,
    vendorCost: 1100000,
    fileUrl: "https://files.kipzprinting.com/designs/brosur-kopi-senja.pdf",
    resiNumber: null,
    status: "PENDING",
    createdAt: "2026-11-18T08:15:00.000Z",
    updatedAt: "2026-11-18T08:15:00.000Z",
  },
  {
    id: "ord_002",
    orderNumber: "KP-2611-002",
    clientId: "cl_002",
    clientName: "Budi Santoso",
    clientCompany: "CV Maju Jaya",
    clientWhatsapp: "081234567802",
    vendorId: "vd_002",
    vendorName: "Prima Digital",
    product: "Kartu Nama",
    spec: "Ivory 260gsm · Spot UV · 5 box",
    qty: 500,
    price: 425000,
    vendorCost: 250000,
    fileUrl: "https://files.kipzprinting.com/designs/kartunama-maju-jaya.pdf",
    resiNumber: null,
    status: "PROSES_CETAK",
    createdAt: "2026-11-18T09:40:00.000Z",
    updatedAt: "2026-11-18T09:40:00.000Z",
  },
  {
    id: "ord_003",
    orderNumber: "KP-2611-003",
    clientId: "cl_003",
    clientName: "Dewi Anggraini",
    clientCompany: "Bloom Florist",
    clientWhatsapp: "081234567803",
    vendorId: "vd_001",
    vendorName: "Sinar Offset",
    product: "Stiker Label",
    spec: "Vinyl Chromo · Die-cut bulat 5cm",
    qty: 2000,
    price: 960000,
    vendorCost: 600000,
    fileUrl: "https://files.kipzprinting.com/designs/stiker-bloom.pdf",
    resiNumber: null,
    status: "PROSES_CETAK",
    createdAt: "2026-11-18T10:05:00.000Z",
    updatedAt: "2026-11-18T10:05:00.000Z",
  },
  {
    id: "ord_004",
    orderNumber: "KP-2611-004",
    clientId: "cl_004",
    clientName: "Andi Pratama",
    clientCompany: "Gym Nusantara",
    clientWhatsapp: "081234567804",
    vendorId: "vd_003",
    vendorName: "MegaPrint",
    product: "Spanduk Flexi",
    spec: "Flexi 340gsm · 3x1 m · Mata ayam",
    qty: 6,
    price: 780000,
    vendorCost: 450000,
    fileUrl: "https://files.kipzprinting.com/designs/spanduk-gym.pdf",
    resiNumber: "JNE-88291039",
    status: "DALAM_PENGIRIMAN",
    createdAt: "2026-11-17T14:20:00.000Z",
    updatedAt: "2026-11-17T14:20:00.000Z",
  },
  {
    id: "ord_005",
    orderNumber: "KP-2611-005",
    clientId: "cl_005",
    clientName: "Sari Wulandari",
    clientCompany: "Rumah Batik Sari",
    clientWhatsapp: "081234567805",
    vendorId: "vd_002",
    vendorName: "Prima Digital",
    product: "Hang Tag",
    spec: "Kraft 300gsm · Tali rami · Lubang 5mm",
    qty: 1500,
    price: 1125000,
    vendorCost: 700000,
    fileUrl: "https://files.kipzprinting.com/designs/hangtag-batik.pdf",
    resiNumber: "SICEPAT-0019283",
    status: "SELESAI",
    createdAt: "2026-11-17T11:10:00.000Z",
    updatedAt: "2026-11-17T11:10:00.000Z",
  },
];

const INITIAL_CASHFLOWS: FallbackCashflow[] = [
  {
    id: "cf_001",
    type: "INCOME",
    amount: 1125000,
    description: "Pelunasan KP-2611-005 · Rumah Batik Sari",
    createdAt: "2026-11-18T09:00:00.000Z",
  },
  {
    id: "cf_002",
    type: "EXPENSE",
    amount: 1100000,
    description: "Bayar vendor Sinar Offset · KP-2611-001",
    createdAt: "2026-11-17T16:30:00.000Z",
  },
  {
    id: "cf_003",
    type: "INCOME",
    amount: 1850000,
    description: "DP & Pelunasan KP-2611-001 · Kopi Senja",
    createdAt: "2026-11-17T10:15:00.000Z",
  },
  {
    id: "cf_004",
    type: "EXPENSE",
    amount: 185000,
    description: "Ongkir kurir JNE & SiCepat",
    createdAt: "2026-11-16T14:00:00.000Z",
  },
  {
    id: "cf_005",
    type: "INCOME",
    amount: 960000,
    description: "Pembayaran KP-2611-003 · Bloom Florist",
    createdAt: "2026-11-15T11:45:00.000Z",
  },
];

const memoryStore = {
  clients: [...INITIAL_CLIENTS],
  vendors: [...INITIAL_VENDORS],
  orders: [...INITIAL_ORDERS],
  cashflows: [...INITIAL_CASHFLOWS],
};

export function getFallbackClients() {
  return memoryStore.clients.map((c) => {
    const clientOrders = memoryStore.orders.filter((o) => o.clientId === c.id);
    return {
      ...c,
      ordersCount: clientOrders.length,
      totalSpent: clientOrders.reduce((sum, o) => sum + o.price, 0),
    };
  });
}

export function addFallbackClient(data: { name: string; company: string; whatsapp?: string | null }) {
  const created: FallbackClient = {
    id: `cl_${Date.now()}`,
    name: data.name,
    company: data.company,
    whatsapp: data.whatsapp || null,
  };
  memoryStore.clients.unshift(created);
  return { ...created, ordersCount: 0, totalSpent: 0 };
}

export function deleteFallbackClient(id: string): boolean {
  const idx = memoryStore.clients.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  memoryStore.clients.splice(idx, 1);
  return true;
}

export function getFallbackVendors() {
  return memoryStore.vendors.map((v) => {
    const vendorOrders = memoryStore.orders.filter((o) => o.vendorId === v.id);
    return {
      ...v,
      activeOrders: vendorOrders.filter((o) => o.status !== "SELESAI").length,
      doneOrders: vendorOrders.filter((o) => o.status === "SELESAI").length,
      totalValue: vendorOrders.reduce((sum, o) => sum + o.price, 0),
    };
  });
}

export function addFallbackVendor(data: { name: string; specialty: string }) {
  const created: FallbackVendor = {
    id: `vd_${Date.now()}`,
    name: data.name,
    specialty: data.specialty,
  };
  memoryStore.vendors.unshift(created);
  return { ...created, activeOrders: 0, doneOrders: 0, totalValue: 0 };
}

export function deleteFallbackVendor(id: string): boolean {
  const idx = memoryStore.vendors.findIndex((v) => v.id === id);
  if (idx === -1) return false;
  memoryStore.vendors.splice(idx, 1);
  return true;
}

export function getFallbackOrders() {
  return memoryStore.orders;
}

export function getFallbackOrderById(id: string) {
  return memoryStore.orders.find((o) => o.id === id || o.orderNumber === id) || null;
}

export function addFallbackOrder(data: {
  clientId: string;
  vendorId: string;
  product: string;
  spec: string;
  qty: number;
  price: number;
  vendorCost?: number;
  fileUrl?: string | null;
}) {
  const now = new Date();
  const seq = String(memoryStore.orders.length + 1).padStart(3, "0");
  const orderNumber = `KP-${now.toISOString().slice(2, 4)}${now.toISOString().slice(5, 7)}-${seq}`;
  const client = memoryStore.clients.find((c) => c.id === data.clientId);
  const vendor = memoryStore.vendors.find((v) => v.id === data.vendorId);

  const created: FallbackOrder = {
    id: `ord_${Date.now()}`,
    orderNumber,
    clientId: data.clientId,
    clientName: client?.name || "Client Kipz",
    clientCompany: client?.company || "-",
    clientWhatsapp: client?.whatsapp || null,
    vendorId: data.vendorId,
    vendorName: vendor?.name || "Mitra Vendor",
    product: data.product,
    spec: data.spec,
    qty: data.qty,
    price: data.price,
    vendorCost: data.vendorCost || 0,
    fileUrl: data.fileUrl || null,
    resiNumber: null,
    status: "PENDING",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memoryStore.orders.unshift(created);
  return created;
}

export function updateFallbackOrderStatus(id: string, status: OrderStatus, resiNumber?: string) {
  const found = memoryStore.orders.find((o) => o.id === id || o.orderNumber === id);
  if (!found) return null;
  found.status = status;
  if (resiNumber) found.resiNumber = resiNumber;
  found.updatedAt = new Date().toISOString();
  return found;
}

export function deleteFallbackOrder(id: string): boolean {
  const idx = memoryStore.orders.findIndex((o) => o.id === id || o.orderNumber === id);
  if (idx === -1) return false;
  memoryStore.orders.splice(idx, 1);
  return true;
}

export function getFallbackCashflows() {
  return memoryStore.cashflows;
}

export function addFallbackCashflow(data: { type: CashflowType; amount: number; description: string }) {
  const created: FallbackCashflow = {
    id: `cf_${Date.now()}`,
    type: data.type,
    amount: data.amount,
    description: data.description,
    createdAt: new Date().toISOString(),
  };
  memoryStore.cashflows.unshift(created);
  return created;
}

export function deleteFallbackCashflow(id: string): boolean {
  const idx = memoryStore.cashflows.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  memoryStore.cashflows.splice(idx, 1);
  return true;
}
