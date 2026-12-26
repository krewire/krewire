---
title: "Struktur Direktori"
description: "Standar struktur direktori proyek Krewire yang lengkap, seragam, dan domain-first dari prototipe hingga produksi."
date: "2026-12-26"
---

# Struktur Direktori

Setiap proyek Krewire menggunakan satu tata letak seragam dan **domain-first**, dirancang untuk berkembang dari prototipe kecil hingga sistem produksi tanpa merombak ulang folder.

> **Mulai ringkas, berkembang di tempat**: gunakan hanya folder yang dibutuhkan (`cmd/`, `app/config/`, `app/modules/`, `views/`, `public/`, `data/`). Tambahkan folder opsional (`api/`, `resources/`, `deploy/`, `tests/e2e/`, `app/jobs/`) seiring pertumbuhan sistem.

---

## 1. Tata Letak Produksi Lengkap

```text
my-app/
├── .github/                  # Workflow CI/CD, template PR/issue, CODEOWNERS
├── .env.example              # Daftar kunci environment variable
├── .env                      # Override rahasia lokal (diabaikan git)
├── .editorconfig             # Aturan format editor bersama
├── .gitattributes            # Aturan line-ending & berkas biner
├── .gitignore                # Mengabaikan .env, .krewire/, data/
├── go.mod                    # Definisi modul Go
├── go.sum                    # Checksum dependensi
├── krewire.yaml              # Metadata proyek & pengaturan workload
├── Makefile                  # Pintasan tugas opsional (build, test, lint, deploy)
├── README.md                 # Ringkasan proyek & panduan cepat
├── SECURITY.md               # Kebijakan pelaporan kerentanan
├── CHANGELOG.md              # Riwayat rilis
├── LICENSE
│
├── cmd/                      # Titik masuk executable tipis (wire & run)
│   ├── my-app/main.go        # Binary server atau CLI utama
│   └── worker/main.go        # Binary worker/scheduler terpisah (opsional)
│
├── app/                      # Kode aplikasi berbasis domain (domain-first)
│   ├── config/               # Konfigurasi bertipe (pkg.krewire.com/go/config)
│   │   ├── config.go         # Default < file YAML < env override
│   │   ├── config_test.go
│   │   ├── app.yaml          # Konfigurasi default non-rahasia (opsional)
│   │   └── app.production.yaml # Override environment produksi (opsional)
│   ├── providers/            # Registrasi service provider & lifecycle hook
│   ├── modules/              # Irisan vertikal per domain fitur
│   │   └── orders/           # Contoh modul fitur
│   │       ├── entity.go     # Entitas domain murni (tanpa tag transport/db)
│   │       ├── model.go      # Model data & konversi entitas
│   │       ├── store.go      # Port persistensi & repository
│   │       ├── service.go    # Aturan bisnis, use case, transaksi
│   │       ├── handler.go    # Handler HTTP / API / RPC
│   │       ├── dto.go        # DTO request/response & validasi (opsional)
│   │       ├── policy.go     # Aturan otorisasi / RBAC (opsional)
│   │       ├── events.go     # Domain event, command, query (opsional)
│   │       ├── module.go     # Registrasi rute, job & provider
│   │       └── orders_test.go # Unit test berdampingan
│   ├── middleware/           # Middleware khusus aplikasi (opsional)
│   ├── jobs/                 # Worker latar belakang, cron & listener (opsional)
│   ├── console/              # Perintah CLI/maintenance aplikasi (opsional)
│   ├── mail/                 # Builder email & payload notifikasi (opsional)
│   └── errors/               # Kode error domain & pemetaan respons (opsional)
│
├── api/                      # Kontrak API & protokol eksternal (opsional)
│   ├── openapi.yaml          # Spesifikasi OpenAPI / REST
│   ├── proto/                # Definisi gRPC / Protobuf
│   ├── graphql/              # Skema GraphQL
│   └── webhooks/             # Skema payload webhook keluar
│
├── database/                 # Evolusi skema & data awal
│   ├── migrations/           # Migrasi up/down SQL atau Go berurutan
│   ├── seeds/                # Seeder berulang untuk data lokal/demo
│   └── factories/            # Factory data pengujian & seeding
│
├── routes/                   # Komposisi rute (opsional)
│   ├── web.go                # Rute SSR browser
│   ├── api.go                # Rute API JSON / REST
│   ├── webhook.go            # Rute webhook masuk
│   └── mcp.go                # Rute tool MCP (opsional)
│
├── views/                    # Template UI server-rendered (.kiw)
│   ├── layouts/              # Shell dokumen HTML bersama
│   ├── pages/                # Halaman berbasis berkas & ter-render
│   ├── components/           # Komponen UI ber-scope yang dapat dipakai ulang
│   └── mail/                 # Template email HTML/teks (opsional)
│
├── resources/                # Sumber aset frontend sebelum kompilasi (opsional)
│   ├── ts/                   # Skrip browser TypeScript (dibundle ke public/assets/)
│   ├── css/                  # Stylesheet sumber & design token
│   └── images/               # Grafis sumber, SVG, ikon
│
├── lang/                     # Katalog lokalisasi (i18n)
│   ├── en/*.json
│   └── id/*.json
│
├── content/                  # Dokumentasi & artikel Markdown (opsional)
│
├── public/                   # Aset statis mentah & hasil kompilasi
│   ├── favicon.svg
│   ├── robots.txt
│   ├── sitemap.xml
│   └── assets/               # JS, CSS, gambar, font hasil bundle/hash
│
├── deploy/                   # Definisi deployment & infrastruktur
│   ├── docker/               # Dockerfile, docker-compose.yml, config proxy
│   ├── k8s/                  # Manifest Kubernetes atau chart (opsional)
│   ├── systemd/              # Unit file service (opsional)
│   └── infra/                # Blueprint infrastruktur deklaratif
│
├── scripts/                  # Skrip otomasi (backup, restore, rilis)
│
├── docs/                     # Dokumentasi proyek
│   ├── adr/                  # Architecture Decision Records
│   ├── api/                  # Panduan integrasi API
│   └── runbooks/             # Runbook operasional, deploy & pemulihan
│
├── tests/                    # Piramida pengujian lintas modul
│   ├── integration/          # Uji integrasi DB, cache, queue & API
│   ├── e2e/                  # Uji alur pengguna end-to-end
│   ├── fixtures/             # Data uji bersama & golden file
│   └── load/                 # Profil uji beban & performa (opsional)
│
├── data/                     # State runtime terpadu (diabaikan git, /app/data di Docker)
│   ├── db/                   # Database SQLite lokal
│   ├── media/                # Berkas media unggahan
│   ├── cache/                # File-based cache aplikasi
│   ├── logs/                 # Log runtime (*.log)
│   ├── backups/              # Snapshot database/state lokal
│   └── app/                  # Workspace, sertifikat, artefak runtime
│
└── .krewire/                 # State toolchain & artefak build (diabaikan git)
    └── build/
        └── cache/            # Cache build inkremental & graf dependensi
```

Untuk aplikasi layanan tunggal, `Dockerfile` dan `docker-compose.yml` dapat diletakkan langsung di root repositori.

---

## 2. Tanggung Jawab Direktori

- **`cmd/`** — Titik masuk executable tipis: muat `app/config`, daftarkan `app/modules/*` dan `app/providers`, pasang `routes/`, lalu jalankan proses.
- **`app/config/`** — Konfigurasi bertipe memakai `pkg.krewire.com/go/config` (**default struct < file YAML < environment variable**). Batasi `docker-compose.yml` hanya untuk topologi, port, volume, dan injeksi rahasia.
- **`app/modules/<domain>/`** — Irisan vertikal domain-first yang menyatukan model, store, service, handler, DTO, policy, event, registrasi modul, dan unit test. Buat modul baru dengan `krew make module orders`.
- **`api/`** — Kontrak API & event yang terbaca mesin (`openapi.yaml`, `proto/`, `graphql/`, `webhooks/`).
- **`database/`** — Migrasi up/down berurutan (`migrations/`), seeder berulang (`seeds/`), dan factory pengujian (`factories/`).
- **`views/` & `resources/`** — Template SSR `.kiw` di `views/` (termasuk `views/mail/`); sumber TypeScript/CSS yang belum dikompilasi di `resources/` dan hasil bundle di `public/assets/`.
- **`lang/`** — Berkas JSON terjemahan per bahasa (`lang/en/*.json`, `lang/id/*.json`).
- **`deploy/` & `scripts/`** — Definisi container, proxy, scheduler, dan IaC di `deploy/`; skrip backup, restore, dan rilis di `scripts/`.
- **`docs/`** — Catatan keputusan arsitektur (`adr/`), panduan API (`api/`), dan runbook operasional (`runbooks/`).
- **`tests/`** — Unit test diletakkan berdampingan dengan kode sumber; uji integrasi, E2E, fixtures, dan beban di `tests/`.
- **`data/` vs `.krewire/build/cache/`** — `data/` (`/app/data`) khusus state runtime (`db/`, `media/`, `cache/`, `logs/`, `backups/`, `app/`). `.krewire/build/cache/` khusus build cache. Keduanya wajib ada di `.gitignore`.

---

## 3. Starter Minimal per Workload

### Situs Statis (`krew new my-site --site`)
```text
my-site/
├── go.mod
├── views/{layouts/Base.kiw,pages/index.kiw,components/}
└── public/assets/
```

### Buku Dokumentasi (`krew new my-docs --book`)
```text
my-docs/
├── go.mod
└── content/docs/{01-introduction.md,02-getting-started.md}
```

### Aplikasi Fullstack (`krew new my-app`)
```text
my-app/
├── go.mod
├── .env.example
├── .gitignore
├── cmd/my-app/main.go
├── app/{config/config.go,modules/}
├── database/migrations/
├── routes/
├── views/{layouts/Base.kiw,pages/index.kiw,components/}
├── lang/
└── public/assets/
```

### CLI Tool (`krew new my-cli --cli`)
```text
my-cli/
├── go.mod
├── cmd/my-cli/main.go
└── app/{config/config.go,modules/}
```

---

## 4. Struktur Monorepo (Multi Aplikasi)

Ketika satu repositori memuat lebih dari satu aplikasi, pisahkan setiap aplikasi di bawah `apps/` alih-alih mencampurnya di root:

```text
my-workspace/
├── go.work                   # Mengoordinasikan modul di apps/ dan packages/ (tanpa root go.mod)
├── krewire.yaml
├── .github/
├── .editorconfig
├── .gitattributes
├── .gitignore
├── apps/                     # Setiap aplikasi mengikuti struktur single-app
│   ├── web/
│   │   ├── go.mod
│   │   ├── krewire.yaml
│   │   ├── cmd/web/main.go
│   │   ├── app/{config/*.go,modules/}
│   │   ├── routes/
│   │   ├── views/{layouts,pages,components}/
│   │   ├── public/
│   │   └── data/
│   └── api/
│       └── ...
├── packages/                 # Library bersama (tidak boleh mengimpor apps/)
│   └── shared/
│       └── go.mod
├── deploy/docker/
├── scripts/
├── docs/
└── tests/
```

Aturan utama:
- Setiap `apps/<name>/` berdiri sendiri dengan manifest, konfigurasi (`app/config/*.go`), view, aset, dan `data/` masing-masing.
- Library internal bersama berada di `packages/<name>/`. Aplikasi boleh mengimpor `packages/`, tetapi `packages/` tidak boleh mengimpor `apps/`, dan antar aplikasi berkomunikasi lewat API atau event.
- Gunakan `go.work` di root repositori tanpa root `go.mod`.

---

## 5. Menyesuaikan Lokasi Path

Jika Anda mengadopsi Krewire di repositori lama, timpa lokasi direktori melalui `krewire.yaml`:

```yaml
project:
  name: "custom-app"
  dirs:
    views: "ui/views"
    public: "static"
    cmd: "entrypoints"
```
