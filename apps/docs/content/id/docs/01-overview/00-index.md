---
title: "Ikhtisar"
description: "Apa itu Krewire, apa yang benar-benar sudah ada di 16 modul Go dan 9 paket TypeScript, dan cara menavigasi dokumentasi."
date: "2026-12-22"
---

# Ikhtisar

Selamat datang di **Dokumentasi Krewire**.

**Krewire** adalah **ekosistem SDLC digital berbasis Go yang modular**, dibangun dari pustaka independen (`pkg.krewire.com/go/*`), lapisan TypeScript ramping untuk browser (`@krewire/*`), dan satu CLI developer (**`krew`**).

Alih-alih menggabungkan semuanya ke satu paket monolitik, Krewire menyediakan **pustaka satu tujuan yang dapat dikomposisikan** dan dibangun bersih dengan `CGO_ENABLED=0`:

- **Web & Docs:** template `.kiw`, SSR, routing radix, dan dokumentasi Markdown (`krew build --target book`).
- **UI Library:** 102 komponen `.kiw`, CSS modular tanpa prefix dengan glassmorphism, dan modul browser TypeScript murni.
- **App & Data:** container dependensi, konfigurasi bertipe, ORM & migrasi (`sqlite`, `postgres`, `mysql`), cache (`redis`), search, dan storage.
- **TUI, Testing & AI:** antarmuka terminal reaktif (`go/tui`), harness pengujian (`go/app/testkit`, `@krewire/test`), serta perkakas MCP/AI (`krew mcp`).

---

## Isi Bab Ini

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.1</span>
      <h3 class="chapter-card-title">
        <a href="/overview/why-krewire">Mengapa Krewire? <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Masalah toolchain yang diselesaikan Krewire, inventaris aktual pustaka dan perintah hari ini, serta alasan Go menjadi fondasi.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.2</span>
      <h3 class="chapter-card-title">
        <a href="/overview/philosophy">Filosofi <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Tiga Pilar (Secure, Sustainable, Scalable) dan prinsip rekayasa di balik pustaka Go modular.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.3</span>
      <h3 class="chapter-card-title">
        <a href="/overview/krewire-workloads">Krewire Workloads <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Gambaran jenis workload (<code>app</code>, <code>cli</code>, <code>site</code>, <code>book</code>, <code>worker</code>, <code>service</code>, <code>gateway</code>, <code>infra</code>).
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.4</span>
      <h3 class="chapter-card-title">
        <a href="/overview/upgrade-guide">Panduan Upgrade <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Cara memperbarui <code>krew</code> dan modul Go independen dengan rapi mengikuti SemVer.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.5</span>
      <h3 class="chapter-card-title">
        <a href="/overview/licensing">Lisensi <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Batas open-core yang memisahkan pustaka/perkakas berlisensi MIT dari layanan platform komersial.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.6</span>
      <h3 class="chapter-card-title">
        <a href="/overview/contributing">Berkontribusi <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Alur kontributor, batas dependensi satu arah, conventional commits, dan gerbang kualitas wajib Go.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.7</span>
      <h3 class="chapter-card-title">
        <a href="/overview/sponsorship">Sponsorship <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Dukung pemeliharaan open-source melalui GitHub Sponsors, kontribusi kode/dokumentasi, atau adopsi produksi.
    </p>
  </div>

</div>

---

## Yang Benar-Benar Ada di Ekosistem

Semua komponen di bawah sudah diimplementasikan dan menjalankan portal Krewire (`krewire.com`, `docs.krewire.com`, `auth.krewire.com`, `dash.krewire.com`, `cloud.krewire.com`, `pkg.krewire.com`, `course.krewire.com`, `open.krewire.com`):

| Area | Modul / Perkakas | Kemampuan Utama |
| :--- | :--- | :--- |
| **Pustaka Go (16 modul)** | `pkg.krewire.com/go/*` (`ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `tui`, `ui`, `web`) | `go.mod` independen per modul; impor hanya yang dipakai. |
| **Paket TypeScript (9)** | `@krewire/*` (`ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`) | Reaktivitas browser, behavior DOM, dan integrasi JS/TS. |
| **UI Library** | `pkg.krewire.com/go/ui` + `@krewire/ui` | 102 komponen `.kiw`, CSS tanpa prefix (`go/ui/styles/src/`), token glassmorphism, dan modul browser `.ts` murni (`go/ui/ts/embedded/`). |
| **Docs & Situs Statis** | `pkg.krewire.com/go/web/docs` + `krew build --target book` | Bab Markdown dwibahasa (142 EN + 142 ID), indeks pencarian, manifest navigasi, progres belajar, dan *content-hash* SHA-256 otomatis (`?v=<hash>`). |
| **Data & Storage** | `pkg.krewire.com/go/data` (`orm`, `db`, `sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`, `fs`, `file`) | Driver yang bisa ditukar di balik satu alur query dan migrasi (`krew migrate`, `krew seed`). |
| **CLI Tunggal** | `krew` | `new`, `init`, `dev`, `build`, `bundle`, `serve`, `run`, `test`, `verify`, `vet`, `fmt`, `migrate`, `seed`, `deploy`, `worker`, `gateway`, `mcp`, `compact`, `doctor`, `release`, `auth`. |

---

## Prinsip Rekayasa Inti

1. **Dependensi modular satu arah ke bawah:** Setiap pustaka punya `go.mod` atau `package.json` sendiri. Pustaka tidak pernah mengimpor `krew` atau aplikasi produk.
2. **Kepemilikan poliglot tanpa duplikasi:** Go menangani SSR, parsing `.kiw`, bundling CSS, dan backend; interaktivitas browser hidup di TypeScript di bawah `ts/ui/` dan dikompilasi ke `assets/krewire.js`.
3. **Tanpa secret hardcoded & tanpa cache basi:** Konfigurasi dan secret diambil dari config bertipe dan environment variable. `krew build` menulis output ke `.krewire/build/` dan otomatis menyematkan query hash SHA-256 8 karakter (`?v=<hash>`).
4. **Satu gerbang kualitas:** Setiap perubahan Go wajib lolos `gofmt -l .`, `go vet ./...`, `go test ./...`, dan `CGO_ENABLED=0 go build ./...`.

---

## Peta Dokumentasi

| Bab | Judul | Fokus |
| :--- | :--- | :--- |
| **1.** | [**Ikhtisar**](/overview) | Inventaris ekosistem, prinsip inti, tiga pilar, dan panduan bab. |
| **2.** | [**Memulai**](/getting-started) | Quickstart, tutorial fullstack, instalasi, DSL `.kiw`, dan panduan Krewire Libraries. |
| **3.** | [**Workloads Secara Mendalam**](/workloads) | Panduan untuk `app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, dan `infra`. |
| **4.** | [**Pustaka Core & Fondasi**](/core-libraries) | Model inti, config, lifecycle, validasi, resiliensi, dan Testing Library. |
| **5.** | [**Pustaka Web & UI**](/web-ui) | Router HTTP, container `go/app`, runtime WASM, UI Library, dan TUI Library. |
| **6.** | [**Krewire UI & Design System**](/ui) | Token CSS modular, glassmorphism, behavior TypeScript, dan komponen `.kiw`. |
| **7.** | [**Data, Storage & Layanan**](/data-services) | ORM (`go/data/*`), caching, search, filesystem, object storage, mail, dan pembayaran. |
| **8.** | [**Keamanan & Platform Ekosistem**](/security-platforms) | Kontrol keamanan, `auth`, `cloud`, `agent`, dan `dash`. |
| **9.** | [**Referensi CLI**](/cli-reference) | Perintah `krew`, konfigurasi, dan scripting. |
| **10.** | [**Panduan & Praktik Terbaik**](/guides) | Deployment, operasi, pengembangan agentic, dan lisensi open-core. |
| **11.** | [**Arsitektur Mendalam**](/architecture) | Batas dependensi, DAG repositori, level scope, dan aliran data. |

---

## Langkah Berikutnya

- Baca [**1.1 Mengapa Krewire? →**](/overview/why-krewire)
- Mulai membangun di [**2. Memulai →**](/getting-started)
- Jelajahi [**6. Krewire UI →**](/ui)
