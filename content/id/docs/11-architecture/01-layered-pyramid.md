---
title: "Piramida Berlapis & Invarian"
description: "Invarian arsitektur inti: piramida Layer 0–5, tanpa dependensi ke atas dan tanpa siklus, impor satu lapisan selama asiklik, pengecualian driver resmi, pemisahan peer melalui Bridge/Gateway, Single Source of Truth (SSOT), dan aturan Go murni."
date: "2026-11-09"
---

# Piramida Berlapis & Invarian

<nav class="track-crumbs" aria-label="Jalur Pendalaman Arsitektur">
<span class="track-crumbs-label">Jalur pendalaman</span>
<ol>
<li><a href="/architecture">Ringkasan</a></li>
<li aria-current="step"><span>1 · Piramida</span></li>
<li><a href="/architecture/ecosystem-dag">2 · DAG ekosistem</a></li>
<li><a href="/architecture/scope-levels">3 · Level cakupan</a></li>
<li><a href="/architecture/data-flow">4 · Alur data</a></li>
</ol>
</nav>

Basis kode Krewire diatur oleh invarian arsitektur yang tidak dapat ditawar di seluruh paket dan workload. Invarian ini ditegakkan oleh tes, bukan sekadar konvensi.

## 1. Baterai Arsitektur Ekosistem

Seluruh ekosistem Krewire berjalan di atas progresi baterai arsitektur terpadu:

```text
Go Stdlib ──► Krewire Libraries ──► Krewire UI | Krewire Auth | Krewire Agent ──► Krewire Cloud ──► Krewire Dash
                                                                                                  (Workspace Terpadu)
```

Setiap tahapan progresi ini digerakkan dan dikelola secara penuh oleh CLI developer `krew` serta dikonfigurasi secara deklaratif melalui konvensi proyek `krew`.

## 2. Piramida Ekosistem (Tanpa Dependensi ke Atas)

Dilihat dari ekosistem secara keseluruhan, setiap repositori berada pada satu lapisan piramida (sumber: `krewire/docs/foundation/ecosystem-dag.md`):

```text
Layer 5: Unified Studio & Apex Portals     Dash (virtual workspace) · krewire.com · krewire.github.io
   ↓
Layer 4: Platform Engines & Cloud          Cloud (PaaS) ∥ Auth (IAM / SSO) ∥ Krew (AI agent)
   ↓
Layer 3: Universal Developer Driver & CLI (krew driven by konvensi zero-configuration)
   ↓
Layer 2: UI Foundation & Domain Libraries  ui (.kiw components) · hub · krewire modules (web, orm, sec, …)
   ↓
Layer 1: Core Foundation & Kernel          model · errs · version · lifecycle
   ↓
Layer 0: Go Standard Library & OS Primitives
```

- **Tanpa dependensi ke atas:** sebuah lapisan boleh mengimpor lapisan yang sama atau lebih rendah (`Layer N → Layer ≤ N`). Impor satu lapisan hanya diizinkan selama grafiknya tetap asiklik; impor ke atas dan setiap siklus langsung maupun tidak langsung dilarang. Produk dan platform pada satu lapisan tetap menjadi peer yang terisolasi (bagian 4).
- **Isolasi kernel:** `model` hanya bergantung pada pustaka standar dan `errs`.
- **Enkapsulasi CLI:** tidak ada pustaka atau paket platform yang boleh mengimpor `krew`. Proyek pengguna yang dihasilkan bergantung pada pustaka Krewire, tidak pernah pada CLI.

## 3. Di Dalam Go Libraries (`krewire/go`)

Krewire Go Libraries (`pkg.krewire.com/go/*`, repositori `krewire/go`) menerapkan gagasan yang sama per modul. Aturan
normatifnya adalah [Kebijakan Dependensi](https://github.com/krewire/go/blob/main/docs/foundation/dependency-policy.md) (berbahasa Inggris); bagian ini merangkumnya. Lapisan dinomori
menurut `id` di kontrak yang dapat dibaca mesin `devtools/conformance/architecture.json`: **lapisan yang lebih tinggi
memiliki nomor yang lebih besar**, "ke atas" berarti menuju nomor yang lebih besar, "ke bawah" menuju nomor yang lebih kecil.

| Layer | Modul Go Libraries (dari kontrak) | Boleh mengimpor |
| :--- | :--- | :--- |
| 3 | `devtools`, `app` | Layer 0–2, dan Layer 3 selama asiklik |
| 2 | `api`, `data`, `security`, `messaging`, `observability`, `async`, `runtime`, `web`, `ui`, `tui`, `cloud`, `ai`, `mcp`, `testing` | Layer 0–1, dan Layer 2 selama asiklik |
| 1 | `core` | Layer 0, dan Layer 1 selama asiklik |
| 0 | Pustaka standar Go | — |

Sebuah pustaka hanya boleh mengimpor tiga jenis kode: **pustaka standar Go**, **Krewire Libraries first-party pada
lapisan yang sama atau lebih rendah**, dan **driver resmi yang disetujui** dari paket adaptor yang disebut oleh catatan
pengecualiannya.

| # | Aturan | Aturan validator |
| :--- | :--- | :--- |
| 1 | **Interoperabilitas satu lapisan** — dua pustaka pada lapisan yang sama boleh saling mengimpor paket selama grafiknya tetap asiklik. Larangan ketat satu lapisan dan urutan kernel "ranked" sebelumnya sudah usang. | — |
| 2 | **Impor ke bawah** tetap diizinkan. | — |
| 3 | **Tanpa impor ke atas** — tidak pernah dari lapisan lebih rendah ke lapisan lebih tinggi, baik di kode produksi maupun tes. | `ARCH-L001` |
| 4 | **Tanpa siklus** — langsung maupun tidak langsung, di dalam satu lapisan maupun lintas lapisan, antar-modul maupun antar-paket, termasuk siklus yang hanya ditutup oleh impor tes. | `ARCH-L003`, `ARCH-L006` |
| 5 | **Isolasi peer produk/platform** tidak berubah: produk dan platform tidak pernah saling mengimpor. | `ARCH-L002` |
| 6 | **Tanpa kode pihak ketiga** kecuali driver resmi yang disetujui, dan tanpa requirement `go.mod` di luar closure yang tercatat. `golang.org/x/...` termasuk pihak ketiga. | `ARCH-P001`, `ARCH-P002` |

Matriks dependensi (baris mengimpor, kolom diimpor):

| Pengimpor \ Diimpor | Stdlib | `core` (L1) | Pustaka (L2) | `devtools`, `app` (L3) | Produk (L4/L5) | Driver disetujui | Pihak ketiga lain |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `core` (L1) | ✓ | asiklik | ✗ ke atas | ✗ ke atas | ✗ ke atas | hanya adaptor | ✗ |
| Pustaka (L2) | ✓ | ✓ | asiklik | ✗ ke atas | ✗ ke atas | hanya adaptor | ✗ |
| `devtools`, `app` (L3) | ✓ | ✓ | ✓ | asiklik | ✗ ke atas | hanya adaptor | ✗ |
| Produk (L4/L5) | ✓ | ✓ | ✓ | ✓ | ✗ antar-peer | kebijakan sendiri | kebijakan sendiri |

Contoh:

- Diizinkan: `web/server` → `ui/components` (satu lapisan, tanpa jalur balik); `data/orm` → `core/errors` (ke bawah).
- Dilarang: `core/app` → `cloud/service` (ke atas); `ai` → `mcp` sementara `mcp` → `ai` (siklus satu lapisan); tes
  `cloud` yang mengimpor `api` padahal `api` sudah menjangkau `cloud` (siklus lewat tes); `web` → `gopkg.in/yaml.v3`
  (utilitas pihak ketiga); mengimpor driver di luar paket adaptornya.

### Pengecualian driver resmi

**Driver resmi terverifikasi** adalah modul yang pemilik upstream kanonikalnya adalah vendor database atau sistem
tersebut, atau proyek yang diakui sistem itu sebagai driver Go-nya — diverifikasi dari `go.mod` modul, origin
module proxy, pemilik repositori, dan berkas lisensinya, tidak pernah dari popularitas atau nama yang memuat "driver".
Driver hanya diimpor oleh paket adaptor tersempit (biasanya blank import yang mendaftarkan driver `database/sql`), tidak
ada tipe driver yang melewati API paket tersebut, dan catatan pengecualiannya memuat: modul dan paket, sumber kanonikal
dan pemilik, target integrasi, versi persis, lisensi, tinjauan pemeliharaan dan keamanan, closure transitif, alasan,
maintainer, serta tanggal tinjauan. Utilitas, wrapper, ORM, framework, dan SDK luas tidak pernah memenuhi syarat.
Catatan saat ini beserta statusnya ada di [audit dependensi](https://github.com/krewire/go/blob/main/docs/foundation/dependency-audit.md).

### Penegakan

`go run ./devtools/conformance/cmd/archcheck` di `krewire/go` memeriksa setiap berkas Go di setiap modul (semua build
tag, termasuk tes) terhadap kontrak dan mencetak, untuk setiap pelanggaran, paket pengimpor, paket yang diimpor, dan
aturannya; impor ke atas, siklus, dan impor pihak ketiga memiliki pesan yang berbeda. Job `architecture` di CI
menjalankannya dan gagal pada pelanggaran apa pun. Lantai dasar tetap berlaku: `core/errors` hanya mengimpor pustaka
standar, dan tidak ada pustaka yang mengimpor `krew`.

## 4. Pemisahan Peer & Pola Bridge/Gateway

Komponen pada lapisan yang sama adalah **peer** (rekan sejajar) dan tetap independen secara lateral:

- **Tanpa keterikatan peer:** produk paralel (`dash`, `cloud`, `auth`, `krew`) tidak pernah mengimpor paket Go atau source tree privat satu sama lain.
- **Mediasi bridge & gateway:** komunikasi antar-peer, atau dengan kapabilitas horizontal, melalui antarmuka standar:
  - **API gateway / reverse proxy** untuk lalu lintas HTTP dan gRPC dengan otorisasi per rute dan rate limiting.
  - **Identitas terfederasi** — OpenID Connect, bearer token OAuth 2.0, dan validasi JWKS publik, tanpa berbagi kredensial database.
  - **Event bus / stream SSE** untuk notifikasi asinkron.
- **Tanpa keterikatan wajib:** `cloud` dan `auth` versi hosted tidak pernah menjadi prasyarat; `dash` dapat berjalan self-hosted tanpa keduanya.

Halaman [DAG Ekosistem](/architecture/ecosystem-dag) mencantumkan sisi modul yang benar-benar ada di antara repositori saat ini.

## 5. Single Source of Truth (SSOT)

Nilai yang harus disepakati oleh seluruh ekosistem dideklarasikan **satu kali**, di dalam paket yang memilikinya:

- **Dilarang:** menyalin tabel literal atau daftar konstanta ke beberapa berkas.
- **Dilarang:** menurunkan ulang logika pengurutan yang sudah memiliki resolver kanonikal.
- **Dilarang:** menduplikasi string versi di Markdown ketika nilainya sudah dideklarasikan di kode.
- **Wajib:** satu pemilik per fakta; ekspor resolver-nya alih-alih mengimplementasikannya ulang di sisi konsumen.

## 6. Go Murni (`CGO_ENABLED=0`)

Setiap pustaka dan binary workload harus dapat dikompilasi silang (cross-compile) ke Linux, macOS (`darwin/arm64`), dan Windows (`windows/amd64`) tanpa toolchain C. CI memeriksanya dengan `CGO_ENABLED=0 go build ./...`. Saat aplikasi membutuhkan driver database, pilih driver Go murni — [tutorial fullstack](/getting-started/fullstack-app-tutorial) menggunakan `modernc.org/sqlite` tepat karena alasan ini. Pilihan itu milik aplikasi Anda; di dalam Krewire Go Libraries, driver pihak ketiga hanya diizinkan melalui pengecualian driver resmi (bagian 3).

---

**Berikutnya:** [**11.2 DAG Ekosistem →**](/architecture/ecosystem-dag)
