---
title: "Mengapa Krewire?"
description: "Mengapa Go menjadi fondasi, apa yang benar-benar sudah diimplementasikan di Krewire hari ini, dan bagaimana pustaka modular menggantikan toolchain yang terfragmentasi."
date: "2026-12-22"
---

# Mengapa Krewire?

Membangun produk nyata biasanya memaksa tim memelihara tiga sampai empat bahasa pemrograman, bundler yang terpisah, format konfigurasi yang berbeda-beda, dan pipeline deployment yang rapuh.

Krewire menggantikan fragmentasi itu dengan **pustaka Go modular**, **lapisan TypeScript ramping untuk browser**, dan **satu CLI (`krew`)** — tanpa *vendor lock-in* dan tanpa dependensi tak terpakai yang ikut terkompilasi ke binary Anda.

---

## 1. Masalah yang Diselesaikan

Stack web modern umumnya terpecah menjadi banyak toolchain begitu proyek berkembang:

```text
Proyek Multi-Stack Umum:
├── Web Frontend:    Runtime JS, bundler, dan framework SPA terpisah
├── Backend API:     Go / Python / Node + setup ORM & auth terpisah
├── Situs Docs:      Docusaurus / MkDocs / Hugo
├── Background Jobs: Celery + Redis atau BullMQ
├── CLI / TUI Tool:  Bahasa berbeda atau skrip ad-hoc
└── Aset & Cache:    Konfigurasi hash/versi manual di tiap build tool
```

Biayanya langsung terasa:

- **Context switching** antar bahasa, format konfigurasi, dan sistem build.
- **Pohon dependensi besar** di mana satu `npm install` menarik ribuan paket transitif ke CI dan produksi.
- **Biaya rewrite** ketika situs statis mulai membutuhkan autentikasi, database, atau komponen interaktif.

---

## 2. Apa yang Benar-Benar Sudah Ada di Krewire

Setiap kemampuan berikut sudah diimplementasikan dan dipakai langsung di portal produksi Krewire (`krewire.com`, `docs.krewire.com`, `auth.krewire.com`, `dash.krewire.com`, `cloud.krewire.com`, `pkg.krewire.com`, `course.krewire.com`, `open.krewire.com`):

| Kebutuhan | Paket / Perintah Aktual | Yang Anda Dapatkan |
| :--- | :--- | :--- |
| **Dokumentasi & Buku Statis** | `krew build --target book` (`pkg.krewire.com/go/web/docs`) | Bab Markdown, i18n dwibahasa, indeks pencarian, manifest navigasi, progres belajar, dan *content-hash* otomatis SHA-256 (`?v=<hash>`). |
| **Situs Statis & SSR** | `krew build` (`pkg.krewire.com/go/web/http`, `router`, `server`) | Template `.kiw`, *server-side rendering*, routing radix, dan bundling aset statis via `krew bundle`. |
| **UI Library** | `pkg.krewire.com/go/ui` + `@krewire/ui` | **105 komponen `.kiw`**, token CSS modular & glassmorphism (`go/ui/styles/src/`), serta modul browser TypeScript murni (`go/ui/ts/embedded/`). |
| **Runtime Aplikasi** | `pkg.krewire.com/go/app` + `@krewire/app` | Container dependensi, konfigurasi bertipe, wiring HTTP/data/mail/worker, utilitas keamanan, dan scaffolding. |
| **Database & ORM** | `pkg.krewire.com/go/data` (`orm`, `db`, `sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`, `fs`) | Satu alur query & migrasi (`krew migrate`, `krew seed`) dengan driver database dan cache yang dapat ditukar. |
| **TUI Library** | `pkg.krewire.com/go/tui` + `@krewire/tui` | Komponen terminal reaktif dan prompt CLI. |
| **Testing Library** | `pkg.krewire.com/go/app/testkit` + `@krewire/test` | Harness pengujian siap pakai berdampingan dengan `go test` standar dan `krew test`. |
| **WebAssembly** | `krew build --target wasm` (`pkg.krewire.com/go/runtime`) | Kompilasi modul Go interaktif ke WASM saat dibutuhkan. |
| **AI & MCP** | `pkg.krewire.com/go/mcp`, `pkg.krewire.com/go/ai`, `krew mcp` | Server Model Context Protocol bawaan dan perkakas agen untuk asisten coding. |
| **CLI Tunggal** | `krew` | `new`, `init`, `dev`, `build`, `bundle`, `serve`, `run`, `test`, `verify`, `vet`, `fmt`, `migrate`, `seed`, `deploy`, `worker`, `gateway`, `mcp`, `compact`, `doctor`, `release`, `auth`. |

---

## 3. Struktur Repositori Aktual

Krewire disusun sebagai **pustaka independen dengan dependensi satu arah ke bawah** — bukan satu paket monolitik besar:

- **16 modul Go** di `pkg.krewire.com/go/*`: `ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `tui`, `ui`, `web`.
- **9 paket TypeScript** di `@krewire/*`: `ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`.
- **142 bab dokumentasi dwibahasa** (EN di `/` dan ID di `/id/`) yang dibangun langsung dengan `krew build --target book`.

Setiap modul memiliki `go.mod` atau `package.json` sendiri. Jika Anda hanya membutuhkan `go/data/orm` atau `go/web/docs`, modul `ai`, `cloud`, atau `worker` tidak ikut masuk ke build Anda.

---

## 4. Tiga Pilar: Secure, Sustainable, Scalable

| Pilar | Implementasi Nyata di Krewire |
| :--- | :--- |
| **Secure** | Modul Go berbasis stdlib, konfigurasi bertipe & secret berbasis env (tanpa kredensial hardcoded), guard path traversal, serta modul keamanan/autentikasi eksplisit (`go/security`, `auth.krewire.com`). |
| **Sustainable** | Binary statis `CGO_ENABLED=0`, output `krew build` terstandar di `.krewire/build/`, *content-hash* aset otomatis (`?v=<8-char-sha256>`), dan satu gerbang kualitas (`gofmt`, `go vet`, `go test`, `go build`). |
| **Scalable** | Modul independen dan provider yang bisa ditukar (`sqlite` ↔ `postgres` ↔ `mysql`, `fs` lokal ↔ `storage`, in-memory ↔ `redis`) sehingga pertumbuhan bersifat aditif, bukan rewrite. |

---

## 5. Mengapa Go sebagai Fondasi?

1. **Stdlib siap produksi:** `net/http`, `html/template`, `embed`, `context`, `log/slog`, dan `testing` mencakup sebagian besar kebutuhan inti tanpa tumpukan dependensi berat.
2. **Satu binary statis (`CGO_ENABLED=0`):** Kode, template, dan aset dikemas sebagai satu artefak portabel tanpa runtime manager (`nvm`, `venv`) di server.
3. **Satu gerbang kualitas:** `gofmt -l .`, `go vet ./...`, `go test ./...`, dan `CGO_ENABLED=0 go build ./...` berlaku seragam di seluruh modul Go.
4. **Kompilasi cepat & konkurensi bawaan:** Layanan dikompilasi dalam hitungan detik dan menangani I/O konkuren secara alami lewat goroutine.
5. **TypeScript murni hanya di sisi browser:** Interaktivitas klien dan perilaku DOM hidup di `ts/ui/` lalu dibundel ke `assets/krewire.js` — bukan string JS inline yang sulit dirawat di dalam Go.

---

## 6. Bertumbuh Tanpa Rewrite

Mulai dari modul terkecil yang Anda butuhkan, lalu tambah kapabilitas hanya saat kebutuhan bisnis menuntutnya:

1. **Dokumentasi / situs statis:** `go/web/docs` atau `krew build` → `.krewire/build/` lengkap dengan hash `krewire.css` & `krewire.js`.
2. **UI interaktif:** Tambahkan komponen `.kiw` dari `go/ui/components` dan behavior TypeScript dari `@krewire/ui` (atau `krew build --target wasm`).
3. **Aplikasi fullstack:** Komposisikan `go/app`, `go/web`, dan `go/data` menjadi satu binary Go dengan SQLite atau PostgreSQL serta `krew migrate`.
4. **Layanan terdistribusi:** Tambahkan `go/async`, `go/messaging`, `go/observability`, `go/cloud`, dan `krew worker` / `krew gateway` seiring skala meningkat.

Tidak ada rewrite antar tahap. Modul yang tidak dipakai tidak menambah ukuran binary.

---

Lanjutkan ke: [**1.2 Filosofi →**](/overview/philosophy) atau [**1.3 Krewire Workloads →**](/overview/krewire-workloads).
