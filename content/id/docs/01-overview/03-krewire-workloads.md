---
title: "Krewire Workloads"
description: "Ringkasan praktis pola workload yang didukung oleh Krewire Libraries dan CLI krew."
date: "2026-12-22"
---

# Krewire Workloads

Krewire menggunakan **satu CLI (`krew`)** dan **pustaka modular independen** (`pkg.krewire.com/go/*`, `@krewire/*`) untuk mencakup berbagai workload perangkat lunak tanpa mencampur banyak toolchain.

---

## Matriks Workload

| Workload | Kegunaan Utama | Perintah CLI | Modul Utama |
| :--- | :--- | :--- | :--- |
| **`app`** | Aplikasi web fullstack, SSR, API JSON, sesi, database | `krew dev`, `krew run`, `krew build` | `go/app`, `go/web`, `go/data`, `go/ui` |
| **`cli`** | Perkakas command-line dan antarmuka terminal interaktif | `krew run`, `krew new my-cli --cli` | `go/tui`, `go/core` |
| **`site`** | Landing page statis, situs pemasaran, portofolio | `krew dev`, `krew build` | `go/ui`, `go/web`, `@krewire/ui` |
| **`book`** | Dokumentasi Markdown multi-bab & manual dwibahasa | `krew build --target book` | `go/web/docs`, `go/ui` |
| **`worker`** | Background job, antrean, retry, tugas terjadwal | `krew worker` | `go/async`, `go/messaging`, `go/app/worker` |
| **`service`** | Microservice HTTP/API dengan tracing dan resiliensi | `krew run` | `go/api`, `go/cloud`, `go/observability` |
| **`gateway`** | Reverse proxy & pintu masuk routing API | `krew gateway` | `go/web`, `go/cloud` |
| **`infra`** | Deklarasi infrastruktur Go & deployment | `krew build --target infra`, `krew deploy` | `go/cloud`, `go/app/infra` |

---

## 1. Aplikasi Web Fullstack (`app`)

Menghasilkan binary statis Go mandiri (`CGO_ENABLED=0`) dengan template `.kiw`, aset CSS/JS terbundel, routing HTTP, dan akses database.

- **Routing & SSR:** `pkg.krewire.com/go/web/http`, `router`, `server`.
- **Persistensi:** `pkg.krewire.com/go/data/orm` dengan driver yang bisa ditukar (`sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`).
- **UI Library:** 102 komponen `.kiw` (`pkg.krewire.com/go/ui/components`) dengan CSS tanpa prefix dan token glassmorphism.
- **CLI Database:** `krew migrate` dan `krew seed`.

```bash
krew new my-app --app
cd my-app
krew dev
krew build
```

---

## 2. Terminal CLI & TUI (`cli`)

Membangun perkakas command-line Go dan antarmuka terminal interaktif menggunakan **TUI Library** (`pkg.krewire.com/go/tui`, `@krewire/tui`).

```bash
krew new my-cli --cli
cd my-cli
krew run -- --help
```

---

## 3. Situs Statis (`site`)

Merender halaman dan komponen `.kiw` menjadi HTML, CSS, dan JS statis di `.krewire/build/`.

- **Satu bundle keluaran:** `assets/krewire.css` dan `assets/krewire.js` dibuat lewat `krew bundle` / `krew build`.
- **Cache busting otomatis:** `krew build` otomatis menambahkan query hash SHA-256 8 karakter (`?v=<hash>`) ke link stylesheet dan script.
- **Tanpa Node.js untuk pengguna akhir:** Build dan penyematan aset berjalan langsung di Go.

```bash
krew new my-site --site
cd my-site
krew dev
krew build
```

---

## 4. Buku Dokumentasi (`book`)

Mengubah direktori Markdown bernomor (seperti `01-overview/01-why-krewire.md`) menjadi situs dokumentasi statis yang dapat dicari melalui `pkg.krewire.com/go/web/docs`.

- **i18n dwibahasa:** Jalankan `krew build --target book` per bahasa (misalnya EN di `/` dan ID di `/id/`).
- **Fitur pembaca bawaan:** Navigasi sidebar, pencarian bab, tombol sebelum/sesudah, progres belajar, dan grid section pelajaran glassmorphic.
- **Hash aset otomatis:** Menyematkan `?v=<8-char-sha256>` pada link `assets/krewire.css` dan `assets/krewire.js` secara otomatis.

```bash
krew build --target book --input content/en/docs --output .krewire/build --base /
krew build --target book --input content/id/docs --output .krewire/build/id --base /id/
```

---

## 5. Background Worker (`worker`)

Menjalankan pemroses tugas asinkron dan antrean menggunakan `pkg.krewire.com/go/async`, `pkg.krewire.com/go/messaging`, dan `pkg.krewire.com/go/app/worker`.

```bash
krew worker
```

---

## 6. Microservice (`service`)

Menggunakan `pkg.krewire.com/go/api`, `pkg.krewire.com/go/cloud`, `pkg.krewire.com/go/security`, dan `pkg.krewire.com/go/observability` untuk membangun layanan HTTP/API mandiri yang berkomunikasi melalui API, OIDC, atau events — tanpa ketergantungan lateral antar layanan.

---

## 7. API Gateway (`gateway`)

Menjalankan reverse proxy / pintu masuk API lewat `krew gateway` untuk merutekan trafik ke layanan upstream.

```bash
krew gateway
```

---

## 8. Infrastruktur (`infra`)

Menangani deklarasi infrastruktur via `krew build --target infra` dan `krew deploy` menggunakan `pkg.krewire.com/go/cloud` dan `pkg.krewire.com/go/app/infra`.

> [!NOTE]
> **WebAssembly** di sisi klien adalah target build di dalam proyek `app` atau `site` (`krew build --target wasm` memakai `pkg.krewire.com/go/runtime`), bukan jenis workload terpisah.

---

Lanjutkan ke: [**1.4 Panduan Upgrade →**](/overview/upgrade-guide).
