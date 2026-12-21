---
title: "Workload Krewire"
description: "Panduan mendalam tentang 8 jenis workload resmi Krewire (app, cli, site, book, worker, service, gateway, infra) dan deteksi bentuk zero-configuration."
date: "2026-12-02"
---

# Workload Krewire

Krewire menyatukan delapan jenis arsitektur workload di bawah satu antarmuka baris perintah (**`krew`**) dengan **deteksi bentuk proyek zero-configuration**.

Alih-alih mewajibkan berkas manifes boilerplate, `krew` memeriksa struktur repositori Anda (`pages/`, `content/`, `go.mod`, entrypoint Go) dan secara otomatis menyimpulkan identitas proyek, target build, mount dokumentasi hybrid (`/docs`), serta lokal i18n (`content/<locale>/docs`). Berkas konvensi *zero-configuration* bersifat opsional dan hanya diperlukan saat Anda ingin menimpa nilai bawaan (misalnya port khusus, base path, atau tabel rute gateway).

---

## Matriks 8 Jenis Workload

| Workload | Nama Kind | Kasus Penggunaan Utama | Eksekusi CLI | Paket Kunci |
| :--- | :--- | :--- | :--- | :--- |
| **Monolit Fullstack** | `app` | Aplikasi web, SSR, API JSON, sesi, akses database | `krew run`, `krew dev`, `krew build` | `web`, `app`, `orm`, `ui`, `hub/*` |
| **CLI & TUI Terminal** | `cli` | Utilitas baris perintah, TUI pengembang interaktif | `krew run`, `krew new my-cli --cli` | `tui/core`, `tui/term`, `errs` |
| **Situs Statis (SSG)** | `site` | Landing page, situs pemasaran, blog, portofolio | `krew build`, `krew dev` | `web/ssg`, `ui/kiw`, `ui/styles`, `ui/ts` |
| **Buku Teknis & Dokumentasi** | `book` | Dokumentasi multi-bab, buku panduan, manual software | `krew build --target book`, `krew dev` | `book` |
| **Worker Latar Belakang** | `worker` | Antrean tugas asinkron, jadwal cron, retry, DLQ | `krew worker` | `resilience`, `cloud` |
| **Microservice** | `service` | API RPC/HTTP terdistribusi, registry layanan, tracing | `krew run`, `krew dash` | `cloud`, `resilience`, `observe` |
| **Infrastruktur Cloud (IaC)** | `infra` | Provisi sumber daya cloud multi-provider (AWS/K8s) | `krew deploy --target infra` | `cloud` |
| **Gateway API** | `gateway` | Reverse proxy deklaratif, middleware per rute, load balancing | `krew gateway`, `krew run` | `web/gateway` |

---

## 1. Monolit Fullstack (`app`)

Workload `app` menghasilkan binary statis Go mandiri (`CGO_ENABLED=0`) yang menyematkan aset web statis, template, migrasi database, dan routing HTTP:

### Karakteristik

- **Nol Dependensi Eksternal:** Dibangun di atas `net/http` dan `embed.FS` bawaan Go. Tidak memerlukan server web eksternal (seperti Apache atau Nginx) untuk pengembangan lokal maupun deployment binary tunggal.
- **Engine Template Terpadu:** Server-Side Rendering (SSR) via `html/template` atau komponen `.kiw` terkompilasi bersama **KrewireCSS** dan **KrewireTS**.
- **API REST & JSON:** Routing radix ekspresif (`router`) dengan group, pengikatan parameter, dan format standar RFC 7807 Problem Details.
- **Persistensi Fleksibel:** Tulis query dengan `orm` lalu tukar SQLite, PostgreSQL, MySQL, atau Redis melalui adapter `hub/*` tanpa mengubah logika bisnis.

### Pembuatan & Menjalankan

```bash
krew new my-app --app
cd my-app
krew dev   # Live reload saat pengembangan
krew run   # Jalankan aplikasi terkompilasi
```

---

## 2. CLI & TUI Terminal (`cli`)

Workload `cli` dirancang untuk membangun utilitas baris perintah, alat bantu pengembang, dan antarmuka pengguna terminal (TUI) yang interaktif:

### Karakteristik

- **Model Terminal Go Murni:** Ditenagai oleh `tui/core` dan `tui/term` tanpa dependensi eksternal, mendukung deteksi `NO_COLOR`/`TERM=dumb` serta sanitasi escape sequence CSI/OSC.
- **Parsing Argumen & Saran Perintah:** Dispatch perintah/subperintah, bantuan `--help` bertahap, saran koreksi salah ketik (fuzzy suggestions), dan disiplin kode keluar POSIX (`errs`).
- **Logging Terstruktur:** Terintegrasi dengan `log/slog` Go untuk keluaran terminal yang terstruktur dan berwarna.

### Pembuatan & Menjalankan

```bash
krew new my-cli --cli
cd my-cli
krew run -- --verbose
```

---

## 3. Situs Statis / SSG (`site`)

Workload `site` menyediakan generator situs statis super cepat yang ditenagai oleh DSL komponen `.kiw`:

### Karakteristik

- **Routing Berbasis Berkas:** `pages/index.kiw` melayani `/`; `pages/about.kiw` melayani `/about`.
- **Nol Beban Toolchain JS:** Menghasilkan HTML semantik, **KrewireCSS** ter-scope (`kui-*` token dan utilitas), serta **KrewireTS** opsional yang di-tree-shake (`data-kui-*` reaktivitas, transisi, dan scroll-reveal) tanpa memerlukan Node.js.
- **Bridge Tailwind Opsional:** Menjembatani Tailwind CSS secara otomatis via `hub/tailwind` bila konfigurasi Tailwind tersedia.
- **Build Inkremental:** Rebuild cepat selama `krew dev` dengan pemuatan ulang langsung ke `.krewire/build`.

### Pembuatan & Menjalankan

```bash
krew new my-site --site
cd my-site
krew dev   # Menjalankan server dev di localhost:8080 dengan live reload
krew build # Menghasilkan bundel statis di .krewire/build
```

---

## 4. Buku Dokumentasi (`book`)

Workload `book` mengompilasi direktori manuskrip Markdown multi-bab menjadi portal dokumentasi teknis yang responsif dan mudah dicari:

### Karakteristik

- **Penomoran Bab Otomatis:** Prefiks direktori dan berkas bernomor (`01-overview/01-why-krewire.md`) dipetakan otomatis menjadi `1. Overview`, `1.1 Why Krewire?`, navigasi sidebar, dan tautan prev/next.
- **Penemuan i18n Zero-Config:** Menempatkan pohon konten terlokalisasi di `content/<locale>/docs` (misalnya `content/en/docs`, `content/id/docs`) otomatis mengonfigurasi routing multibahasa dan tag `<html lang>`.
- **Koeksistensi Situs Hybrid:** Ketika `pages/` dan `content/` sama-sama ada di proyek, `krew` otomatis memasang buku dokumentasi di `/docs/` dengan Daftar Isi (TOC) aktif sementara landing page `site` memegang `/`.
- **Tema Terang & Gelap:** Pengalih tema persisten yang sinkron dengan preferensi OS via `localStorage`.

### Pembuatan & Menjalankan

```bash
krew new my-docs --book
cd my-docs
krew dev
```

---

## 5. Worker Latar Belakang (`worker`)

Workload `worker` menjalankan pemroses tugas asinkron di latar belakang, antrean tugas terdistribusi, dan penjadwal cron:

### Karakteristik

- **Retry & Backoff Tangguh:** Mendukung exponential backoff yang dapat dikonfigurasi, jitter, dan batas percobaan ulang maksimum.
- **Dead-Letter Queue (DLQ):** Tugas yang gagal dikarantina secara aman untuk inspeksi dan pemutaran ulang (replay).
- **Graceful Shutdown:** Menghormati sinyal OS (`SIGINT`, `SIGTERM`), menyelesaikan tugas aktif secara bersih via `lifecycle` sebelum keluar.

### Pembuatan & Menjalankan

```bash
krew new my-worker --worker
cd my-worker
krew worker --queue memory
```

---

## 6. Microservice (`service`)

Workload `service` membekali microservice Go berthroughput tinggi dengan pola layanan terdistribusi cloud-native:

### Karakteristik

- **Service Registry & Discovery:** Integrasi penemuan layanan dan routing yang bersih di seluruh topologi terdistribusi.
- **Primitif Resiliensi:** Circuit breaker, timeout permintaan, retry, dan concurrency bulkhead bawaan (`resilience`).
- **Tracing & Metrik Terdistribusi:** Instrumentasi OpenTelemetry (OTel) bawaan (`observe`) dengan propagasi W3C `traceparent`.

### Pembuatan & Menjalankan

```bash
krew new my-service --service
cd my-service
krew run
```

---

## 7. Infrastruktur Cloud (`infra`)

Workload `infra` memungkinkan pengembang mendeklarasikan arsitektur cloud langsung dalam bahasa Go:

### Karakteristik

- **Struct Go Deklaratif:** Definisikan klaster komputasi, jaringan, database, dan penyimpanan objek menggunakan deklarasi Go bertipe alih-alih HCL atau YAML.
- **Perencanaan Deterministik:** `krew deploy --target infra --plan` menghasilkan grafik eksekusi tanpa efek samping sebelum diterapkan.
- **Dukungan Multi-Provider:** Driver untuk topologi AWS dan Kubernetes.

### Pembuatan & Menjalankan

```bash
krew new my-infra --infra
cd my-infra
krew deploy --target infra --plan
krew deploy --target infra
```

---

## 8. Gateway API (`gateway`)

Workload `gateway` adalah reverse proxy mandiri yang meneruskan lalu lintas ke satu atau lebih layanan upstream dengan tabel rute deklaratif:

### Karakteristik

- **Routing Deklaratif:** Rute exact dan prefix, pencocokan metode per rute, serta `target_url` tetap atau `service` yang diselesaikan via registry.
- **Middleware Per Rute:** CORS, tracing, timeout, rate limiting, dan circuit breaking dikomposisikan per rute.
- **Service Discovery:** Penyeimbangan beban round-robin di atas endpoint terdaftar; upstream yang tidak tersedia mengembalikan `502` dengan body Problem JSON terstruktur.
- **Satu Tabel Rute, Dua Runner:** `krew run` mengeksekusi binary proyek; `krew gateway` menjalankan gateway secara langsung tanpa rebuild.

### Menjalankan

```bash
krew gateway --port 8080 --routes "/api=user-service"
```

> [!NOTE]
> WebAssembly di sisi klien adalah sebuah **pustaka**, bukan tipe workload. `runtime` mengompilasi Go ke WASM di dalam proyek `app` atau `site` melalui `krew build --target wasm` — lihat [Web Runtime & WASM](/web-ui/web-runtime). Untuk interaktivitas DOM deklaratif yang ringan tanpa WASM, komponen `.kiw` menggunakan **KrewireTS** (`ui/ts`).

---

## Rangkuman

Dengan deteksi bentuk proyek zero-configuration, Krewire menyesuaikan diri secara otomatis terhadap direktori dan modul Go di repositori Anda sambil menjaga seluruh 8 tipe workload di bawah satu CLI (`krew`) dan toolchain Go murni yang konsisten.

Lanjutkan ke [**1.4 Panduan Pembaruan →**](/overview/upgrade-guide) untuk memahami penomoran versi, migrasi zero-config, dan pembaruan dependensi.
