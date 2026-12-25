---
title: "Struktur Direktori"
description: "Tata letak direktori proyek Krewire yang seragam dan domain-first."
date: "2026-12-26"
---

# Struktur Direktori

Setiap proyek Krewire menggunakan satu tata letak direktori yang seragam dan **domain-first**, mudah berkembang dari prototipe kecil hingga aplikasi produksi modular.

---

## 1. Tata Letak Proyek Standar

```text
my-app/
├── go.mod                # Definisi modul Go
├── go.sum                # Checksum dependensi
├── krewire.yaml          # Metadata proyek & konfigurasi workload
├── .env.example          # Daftar kunci environment variable
├── .env                  # Override rahasia lokal (diabaikan git)
├── .gitignore            # Mengabaikan .env, .krewire/, data/
├── Dockerfile            # Definisi build container
├── docker-compose.yml    # Topologi, port, volume, dan injeksi rahasia
│
├── cmd/                  # Titik masuk executable tipis (wire & run)
│   └── my-app/
│       └── main.go
│
├── app/                  # Kode aplikasi berbasis domain (domain-first)
│   ├── config/           # Konfigurasi bertipe (pkg.krewire.com/go/config)
│   │   ├── config.go     # Default < file YAML < env override
│   │   └── config_test.go
│   ├── modules/          # Irisan vertikal per domain fitur
│   │   └── orders/       # Contoh modul fitur
│   │       ├── model.go  # Entitas domain & model data
│   │       ├── store.go  # Port persistensi & repository
│   │       ├── service.go # Aturan bisnis & use case
│   │       ├── handler.go # Handler HTTP / API / RPC
│   │       ├── module.go  # Registrasi rute & provider
│   │       └── orders_test.go
│   ├── middleware/       # Middleware khusus aplikasi (opsional)
│   └── jobs/             # Worker latar belakang & tugas terjadwal (opsional)
│
├── database/             # Evolusi skema & data awal
│   ├── migrations/       # Migrasi up/down SQL atau Go berurutan
│   ├── seeds/            # Seeder untuk data lokal dan demo
│   └── factories/        # Factory data untuk pengujian & seeding
│
├── routes/               # Komposisi rute (opsional)
│   ├── web.go            # Rute SSR browser
│   ├── api.go            # Rute API JSON / REST
│   └── mcp.go            # Rute tool MCP (opsional)
│
├── views/                # Template UI (.kiw)
│   ├── layouts/          # Shell dokumen HTML bersama
│   ├── pages/            # Halaman berbasis berkas & ter-render
│   └── components/       # Komponen UI ber-scope yang dapat dipakai ulang
│
├── lang/                 # Katalog lokalisasi
│   ├── en/*.json
│   └── id/*.json
│
├── content/              # Dokumentasi & artikel Markdown (opsional)
│
├── public/               # Aset statis yang disajikan apa adanya
│   ├── favicon.svg
│   ├── robots.txt
│   └── assets/           # Skrip klien, stylesheet, dan gambar
│
├── data/                 # State runtime terpadu (diabaikan git, /app/data di Docker)
│   ├── db/               # Database SQLite lokal
│   ├── media/            # Berkas media hasil unggahan
│   ├── cache/            # File-based cache aplikasi
│   ├── logs/             # Log runtime (*.log)
│   └── app/              # Workspace, sertifikat, artefak runtime
│
├── docs/                 # Dokumentasi proyek
├── tests/                # Pengujian integrasi & E2E lintas modul (opsional)
│
└── .krewire/             # State toolchain & artefak build (diabaikan git)
    └── build/
        └── cache/        # Cache build inkremental & graf dependensi
```

---

## 2. Tanggung Jawab Direktori

### `cmd/` (Titik Masuk)
Jaga `cmd/<app>/main.go` tetap tipis: muat konfigurasi dari `app/config`, daftarkan modul dari `app/modules/*`, pasang rute, lalu jalankan server atau CLI.

### `app/config/` (Konfigurasi Bertipe)
Definisikan struct konfigurasi bertipe menggunakan `pkg.krewire.com/go/config`. Urutan prioritas: **default struct < file YAML < environment variable**. Batasi `docker-compose.yml` hanya untuk topologi, port, volume, dan injeksi rahasia.

### `app/modules/<domain>/` (Irisan Vertikal Domain-First)
Kelompokkan model, store, service, handler, registrasi modul, dan pengujian setiap fitur dalam satu folder (`app/modules/orders/`, `app/modules/users/`, `app/modules/billing/`). Buat modul baru dengan:

```bash
krew make module orders
```

### `database/` (Migrasi, Seeder, Factory)
- `database/migrations/`: migrasi up/down SQL atau Go berurutan.
- `database/seeds/`: seeder yang dapat dijalankan ulang untuk setup lokal dan demo.
- `database/factories/`: pembuat data pengujian.

### `views/` (Template & UI)
- `views/layouts/`: cangkang HTML luar bersama yang membungkus konten halaman.
- `views/pages/`: rute berbasis berkas dan ter-render (misalnya `index.kiw` → `/`, `pricing.kiw` → `/pricing`).
- `views/components/`: komponen `.kiw` ber-scope yang dapat dipakai ulang.

### `lang/` (Lokalisasi)
Simpan berkas JSON terjemahan di bawah `lang/<locale>/*.json` (misalnya `lang/en/common.json` dan `lang/id/common.json`).

### `public/` (Aset Statis)
Disajikan apa adanya tanpa pra-pemrosesan:
- `public/favicon.svg` → `/favicon.svg`
- `public/robots.txt` → `/robots.txt`
- `public/assets/*.css` dan `*.js` ditautkan ke halaman secara otomatis.

### `data/` vs `.krewire/build/cache/`
- **`data/`** (diabaikan git, di-mount di `/app/data` pada Docker): khusus state runtime — `data/db/`, `data/media/`, `data/cache/`, `data/logs/*.log`, dan `data/app/`.
- **`.krewire/build/cache/`** (diabaikan git): khusus build cache — cache generasi statis inkremental dan cache kompilasi/workgraph. Jangan mencampurkan build cache ke dalam `data/cache/`.

---

## 3. Tata Letak Khusus per Workload

Setiap workload mengikuti konvensi yang sama dan hanya menyertakan folder yang diperlukan:

### Situs Statis (`krew new my-site --site`)
```text
my-site/
├── go.mod
├── views/
│   ├── layouts/Base.kiw
│   ├── pages/index.kiw
│   └── components/
└── public/assets/
```

### Buku Dokumentasi (`krew new my-docs --book`)
```text
my-docs/
├── go.mod
└── content/docs/
    ├── 01-introduction.md
    └── 02-getting-started.md
```

### Aplikasi Fullstack (`krew new my-app`)
```text
my-app/
├── go.mod
├── cmd/my-app/main.go
├── app/
│   ├── config/config.go
│   └── modules/
├── database/migrations/
├── routes/
├── views/
│   ├── layouts/Base.kiw
│   ├── pages/index.kiw
│   └── components/
├── lang/
├── public/assets/
├── .env.example
└── .gitignore
```

### CLI Tool (`krew new my-cli --cli`)
```text
my-cli/
├── go.mod
├── cmd/my-cli/main.go
└── app/
    ├── config/config.go
    └── modules/
```

---

## 4. Menyesuaikan Lokasi Path

Jika Anda mengadopsi Krewire di repositori yang sudah ada, timpa path direktori melalui `krewire.yaml`:

```yaml
project:
  name: "custom-app"
  dirs:
    views: "ui/views"
    public: "static"
    cmd: "entrypoints"
```
