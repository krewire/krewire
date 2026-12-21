---
title: "Ringkasan Ekosistem"
description: "Selamat datang di Krewire — Pustaka Go Modular untuk Setiap Workload. Pelajari ekosistem 12 repositori, arsitektur 6 lapis, alur zero-configuration, filosofi, dan 8 jenis workload."
date: "2026-12-02"
---

# Ringkasan Ekosistem (Overview)

Selamat datang di **Dokumentasi Krewire**.

**Krewire** adalah ekosistem **SDLC digital menyeluruh** open-source yang disajikan sebagai **Pustaka Go Modular**: paket Go murni (`CGO_ENABLED=0`) yang independen dan bertujuan tunggal, dikomposisikan di balik satu CLI (**`krew`**) dengan **default zero-configuration** (serta override opsional melalui konvensi *zero-configuration*) untuk membangun, menguji, dan men-deploy **delapan workload berbeda**:

1. **Monolit Web Fullstack (`app`)**
2. **Antarmuka Terminal & TUI (`cli`)**
3. **Situs Statis Berkecepatan Tinggi (`site`)**
4. **Buku Dokumentasi Terstruktur (`book`)**
5. **Worker Latar Belakang & Antrean Tugas (`worker`)**
6. **Microservices Terdistribusi (`service`)**
7. **Infrastruktur Cloud sebagai Kode (`infra`)**
8. **Gateway API (`gateway`)**

---

## Isi Bab Ini

Bab **Ringkasan Ekosistem** ini memperkenalkan peta ekosistem, filosofi inti, arsitektur teknis, dan alur kerja rekayasa di Krewire:

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.1</span>
      <h3 class="chapter-card-title">
        <a href="/overview/why-krewire">Mengapa Krewire? <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Pahami bagaimana Krewire memecahkan fragmentasi toolchain modern, menggantikan tumpukan multi-bahasa, dan memungkinkan pertumbuhan sistem progresif tanpa penulisan ulang (rewrite).
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.2</span>
      <h3 class="chapter-card-title">
        <a href="/overview/philosophy">Filosofi Inti <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Telusuri filosofi dasar, Tiga Pilar (Secure, Sustainable, Scalable), dan tujuh prinsip rekayasa yang mendasari Krewire.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.3</span>
      <h3 class="chapter-card-title">
        <a href="/overview/krewire-workloads">Workload Krewire <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Pelajari 8 tipe workload resmi (<code>app</code>, <code>cli</code>, <code>site</code>, <code>book</code>, <code>worker</code>, <code>service</code>, <code>gateway</code>, <code>infra</code>) serta deteksi bentuk proyek zero-configuration.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.4</span>
      <h3 class="chapter-card-title">
        <a href="/overview/upgrade-guide">Panduan Pembaruan <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Ketahui janji kompatibilitas SemVer, migrasi menuju zero-configuration (<code>konvensi zero-configuration</code> opsional), serta cara memperbarui CLI <code>krew</code> dan modul Go.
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
      Periksa inventaris lisensi repositori terverifikasi, klasifikasi tier open-core di <code>model</code>, dan aturan yang melindungi inti gratis.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.6</span>
      <h3 class="chapter-card-title">
        <a href="/overview/contributing">Panduan Kontribusi <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Ikuti alur kerja kontributor, invarian arsitektur 6 lapis, conventional commits, dan gerbang mutu wajib.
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
      Dukung pemeliharaan open-source berkelanjutan melalui GitHub Sponsors, kontribusi kode dan dokumentasi, atau adopsi di produksi.
    </p>
  </div>

</div>

---

## Peta Ekosistem & Arsitektur 6 Lapis

Krewire ditata dalam **12 repositori** dengan struktur **Piramida 6 Lapis (6-Layer Pyramid)** yang menerapkan dependensi satu arah ke bawah (`Layer N → Layer < N`) dan nol kopling lateral antar-platform sejajar:

```text
Layer 5: Portal Puncak & Workspace
         dash (13 modul), krewire.com (site + docs + mcp), krewire.github.io, internal
   ↓
Layer 4: Engine Enterprise & PaaS
         cloud (13 modul: runner, supervisor, gateway, controlplane, mtls, secrets)
         auth  (12 modul: identity, rbac, sso, webauth, delegation, audit)
   ↓
Layer 3: Driver Pengembang Universal & CLI
         krew  (4 modul: cli, core, conformance, version)
   ↓
Layer 2: Pustaka Domain, UI, TUI, Agen & Adapter
         krewire (35 modul stdlib: web, orm, book, router, runtime, cache, sec, ...)
         hub     (9 port/adapter: sqlite, postgres, mysql, redis, svelte, tailwind, vue, plugin, resolver)
         ui      (11 modul: 66 komponen .kiw, KrewireCSS styles, KrewireTS runtime, dsl, kiw, form)
         tui     (2 modul: core, term)
         agent   (3 modul: core, conformance, version)
   ↓
Layer 1: Fondasi Inti & Kernel
         model, lifecycle, errs, version
   ↓
Layer 0: Pustaka Standar Go & Primitif OS (net/http, html/template, embed, crypto, slog)
```

Setiap repositori Go mematuhi aturan **Pure Multi-Module Monorepo**: **tidak ada `go.mod` di root repositori**. Setiap paket berada di `<repo>/<modul>/go.mod` dan dikoordinasikan secara lokal melalui `go.work`, sehingga proyek hanya mengimpor dan mengompilasi modul yang benar-benar digunakan.

---

## Tiga Pilar

Setiap kapabilitas yang dirilis oleh Krewire wajib memenuhi tiga pilar utama — **secure**, **sustainable**, dan **scalable** — sebagai standar kelayakan arsitektur:

| Pilar | Ringkasan |
| :--- | :--- |
| **Secure** | Keamanan adalah standar utama: grafik dependensi mengutamakan pustaka standar Go (stdlib), penjaga traversal `SafePath`, kontrol selaras OWASP/CWE, dan rahasia direferensikan via `${env:NAME}` — tidak pernah disimpan di kode. |
| **Sustainable** | Biaya mendekati nol yang dirancang secara sadar: binary statis tunggal `CGO_ENABLED=0` (target desain 10–30 MB RAM, belum di-benchmark), baterai opsional (opt-in), dan fondasi open-core MIT permanen. |
| **Scalable** | Bertumbuh tanpa menulis ulang: alur progresif dari situs statis hingga layanan mikro dan infrastruktur cloud, dari VPS $5 hingga skala besar. |

## Prinsip Inti Rekayasa

Krewire dibangun berlandaskan empat prinsip rekayasa utama:

1. **Go sebagai Fondasi Arsitektural:** Standar Go (`net/http`, `html/template`, `embed`, `context`, `slog`, `flag`) mentenagai setiap lapisan. Driver pihak ketiga (`sqlite`, `postgres`, `mysql`, `redis`) dan bridge frontend (`svelte`, `tailwind`, `vue`) diisolasi ketat di `hub/*`, menjaga `krewire/*` tetap di pustaka standar Go (pengecualian: dependensi gambar dan minifikasi di `krewire/web`).
2. **Modular di Setiap Cakupan (SRP & SoC):** Dirancang menggunakan prinsip Tanggung Jawab Tunggal (*Single Responsibility Principle*) dan Kohesi Tinggi di lima cakupan (`Workspace ⊃ Module ⊃ Domain ⊃ Service ⊃ Unit`). Mulailah dari monolit modular sederhana, lalu ekstrak worker atau microservice secara bersih saat lalu lintas meningkat — tanpa merombak logika bisnis.
3. **Bebas Kelelahan Toolchain JavaScript:** Bangun situs statis, portal dokumentasi, dan aplikasi fullstack dengan komponen `.kiw`, **KrewireCSS** (gaya dan token ter-scope `kui-*`), serta **KrewireTS** (reaktivitas `data-kui-*` tanpa dependensi, transisi enter/leave, dan scroll-reveal), atau kompilasi Go ke WebAssembly (`runtime`) — seluruhnya tanpa Node.js, `npm`, maupun `node_modules`.
4. **Pengalaman Pengembang Zero-Configuration:** Kelola seluruh siklus hidup perangkat lunak melalui **satu binary CLI tunggal (`krew`)**. `krew` mendeteksi otomatis bentuk proyek Anda (`pages/`, `content/`, `go.mod`, lokal i18n) dan menyimpulkan nilai bawaan secara cerdas; konvensi *zero-configuration* sepenuhnya opsional dan hanya diperlukan untuk override khusus.

---

## Peta Dokumentasi

Pelajari panduan lengkap untuk ekosistem Krewire:

| Bab | Judul | Fokus |
| :--- | :--- | :--- |
| **1.** | [**Ringkasan Ekosistem**](/) | Peta ekosistem, arsitektur 6 lapis, prinsip inti, tiga pilar, dan gambaran umum workload. |
| **2.** | [**Memulai (Getting Started)**](/getting-started) | Jalur pemula: quickstart, tutorial aplikasi fullstack, instalasi, default zero-config, dan DSL `.kiw`. |
| **3.** | [**Workload Mendalam**](/workloads) | Arsitektur rinci untuk 8 jenis workload (`app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, `infra`). |
| **4.** | [**Pustaka Inti & Fondasi**](/core-libraries) | Model domain dasar, supervisor siklus hidup kernel, konfigurasi, validasi, resiliensi, dan pengujian. |
| **5.** | [**Framework Web & UI**](/web-ui) | Router radix HTTP, wadah aplikasi monolit, runtime WebAssembly, dan toolkit TUI. |
| **6.** | [**Krewire UI & Design System**](/ui) | KrewireCSS, KrewireTS, design tokens, dan seluruh 66 komponen `.kiw` dengan pratinjau langsung. |
| **7.** | [**Data, Penyimpanan & Layanan**](/data-services) | ORM multi-driver (adapter `hub/*`), penyimpanan objek, sistem berkas virtual, caching, email transaksional, dan pembayaran. |
| **8.** | [**Keamanan & Platform Ekosistem**](/security-platforms) | Kontrol keamanan, platform identitas `auth`, PaaS hybrid `cloud`, engine AI `agent`, dan workspace `dash`. |
| **9.** | [**Referensi CLI**](/cli-reference) | Katalog perintah `krew`, skema flag CLI `krew`, dan otomasi tugas. |
| **10.** | [**Panduan & Praktik Terbaik**](/guides) | Invarian desain arsitektur, ketentuan lisensi open-core, dan panduan deployment produksi. |
| **11.** | [**Pendalaman Arsitektur**](/architecture) | Platform engineering: piramida berlapis, DAG ekosistem, level cakupan, dan alur data. |

---

## Langkah Selanjutnya

Untuk mulai membangun bersama Krewire, telusuri sub-bab berikut secara berurutan:

- Lanjutkan ke [**1.1 Mengapa Krewire? →**](/overview/why-krewire)
- Langsung ke [**2. Memulai (Getting Started) →**](/getting-started)
- Atau pelajari [**3. Workload Mendalam →**](/workloads)
