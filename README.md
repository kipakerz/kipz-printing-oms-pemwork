# KipzPrinting OMS (jQuery + AJAX + Vercel + Neon PostgreSQL)

Aplikasi **Order Management System (OMS)** untuk percetakan **KipzPrinting** yang direstrukturisasi penuh menggunakan:

- **Frontend**: HTML5, Pure CSS (Design System KipzPrinting), **jQuery 3.7.1**, dan **AJAX (`$.ajax`)**
- **Backend**: Express REST API di **Vercel Serverless Function** (`api/index.ts`)
- **Database**: **Neon PostgreSQL** via **Prisma ORM** (tanpa Supabase)
- **PDF & QR**: `pdfkit` + `qrcode` (SPK PDF dengan QR desain + Invoice PDF tanpa bocor data vendor)
- **Auth**: Stateless JWT (`HttpOnly` Cookie) dengan Role-Based Access (`ADMIN` & `PRODUKSI`)

---

## Struktur Proyek

```text
├── api/
│   └── index.ts              # Entry point Vercel Serverless Function (/api/*)
├── prisma/
│   ├── schema.prisma         # Schema Prisma (Neon PostgreSQL)
│   └── seed.ts               # Seeder akun Admin/Produksi, Client, Vendor, Order, Arus Kas
├── public/                   # Frontend Statis (Vercel Output Directory)
│   ├── index.html            # Dashboard Admin (SPA routing via jQuery + History API)
│   ├── login.html            # Halaman Login
│   ├── produksi.html         # Panel Mobile-First Kepala Produksi
│   ├── css/styles.css        # Design system KipzPrinting
│   ├── js/
│   │   ├── api.js            # Wrapper jQuery $.ajax terpusat
│   │   ├── utils.js          # Formatter IDR, tanggal, badge status, modal, toast
│   │   ├── login.js          # Handler login AJAX
│   │   ├── admin.js          # Controller Admin (Orders, Client, Vendor, Pengiriman, Laporan, Katalog, Arus Kas)
│   │   └── produksi.js       # Controller Kepala Produksi (Antrian + Input Resi + WA)
│   └── vendor/jquery.min.js  # jQuery 3.7.1 lokal
├── scripts/
│   └── copy-vendor.cjs       # Menyalin jquery.min.js ke public/vendor saat install/build
├── server/
│   ├── app.ts                # Express REST API app
│   ├── dev.ts                # Server development lokal
│   ├── lib/                  # Prisma, Auth JWT, PDFKit, WhatsApp, Fallback Demo Data
│   └── routes/               # REST routes: auth, orders, clients, vendors, cashflows, documents
└── vercel.json               # Konfigurasi routing & serverless function Vercel
```

---

## Menjalankan Secara Lokal

1. Install dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu masukkan `DATABASE_URL` dari **Neon PostgreSQL** (opsional: jika belum diisi, aplikasi otomatis berjalan di **Mode Demo**).
3. Push schema & seed data ke Neon PostgreSQL:
   ```bash
   npm run db:push
   npm run seed
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000/login`.

---

## Akun Uji Coba

| Role | Email | Password | Akses |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@kipzprinting.com` | `admin123` | Semua modul (`/`, `/client`, `/vendor`, `/pengiriman`, `/laporan`, `/katalog-produk`, `/arus-kas`, `/produksi`) |
| **PRODUKSI** | `produksi@kipzprinting.com` | `produksi123` | Khusus `/produksi` (antrian cetak, SPK PDF, QR, input resi) |

---

## Deploy ke Vercel + Neon PostgreSQL

1. Push repository ini ke GitHub / GitLab / Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com/new) dan import repository.
   - Framework Preset: **Other** (konfigurasi otomatis dibaca dari `vercel.json`).
   - Build Command: `npm run build`
   - Output Directory: `public`
3. Hubungkan Database **Neon PostgreSQL**:
   - Di proyek Vercel, buka tab **Storage** -> **Create Database** -> pilih **Neon** (Postgres).
   - Neon otomatis menambahkan variabel `DATABASE_URL` ke Environment Variables Vercel.
   - Tambahkan juga `JWT_SECRET` (string acak minimal 32 karakter).
   - (Opsional) Tambahkan `WHATSAPP_API_URL` & `WHATSAPP_API_TOKEN` jika memakai Fonnte/Wablas.
4. Setelah deploy pertama, jalankan migrasi schema & seed satu kali dari komputer lokal (dengan `DATABASE_URL` Neon di `.env`):
   ```bash
   npm run db:push
   npm run seed
   ```
5. Selesai! Aplikasi siap digunakan di URL production Vercel Anda.

---

## Daftar REST API (Dikonsumsi oleh jQuery `$.ajax`)

- `GET /api/health` - Cek status server & koneksi Neon PostgreSQL
- `POST /api/auth/login` | `POST /api/auth/logout` | `GET /api/auth/me`
- `GET /api/orders` | `GET /api/orders/:id` | `POST /api/orders` | `PATCH /api/orders/:id/status` | `DELETE /api/orders/:id`
- `GET /api/clients` | `POST /api/clients` | `DELETE /api/clients/:id`
- `GET /api/vendors` | `POST /api/vendors` | `DELETE /api/vendors/:id`
- `GET /api/cashflows` | `POST /api/cashflows` | `DELETE /api/cashflows/:id`
- `GET /api/pdf/spk/:id` | `GET /api/pdf/invoice/:id` | `GET /api/qr/:id`
