---
title: "Konfigurasi"
description: "Default zero-configuration di krew serta skema override opsional `krewire.yaml`."
date: "2026-12-22"
---

# Konfigurasi

Krewire beroperasi secara **zero-configuration secara default**. Proyek standar (`site`, `book`, hybrid `site` + `/docs`, `app`, `cli`) dapat di-build, dijalankan, dan di-deploy tanpa berkas konfigurasi.

Saat Anda membutuhkan penyesuaian khusus (seperti port non-default, direktori output, atau tabel rute `gateway`), Anda dapat menambahkan berkas opsional **`krewire.yaml`**.

---

## 1. Default Zero-Configuration

Ketika `krewire.yaml` tidak ada, `krew` menyimpulkan konfigurasi secara otomatis dari tata letak repositori Anda:

1. **Nama & Judul Proyek:** Disimpulkan dari nama dasar modul `go.mod` atau nama direktori workspace.
2. **Output Build & Base URL:** Default ke `.krewire/build` dan `/` (dapat di-override kapan saja lewat `--output` atau `--base`).
3. **Mounting Hybrid Site + Docs:** Jika `views/pages/` (atau `pages/`) dan `content/` sama-sama ada, `krew` otomatis memasang buku dokumentasi di `/docs` dengan `book.toc: true`, sementara `pages/` memegang `/`.
4. **Penemuan i18n Multibahasa:** Direktori terlokalisasi di bawah `content/<locale>/docs` (mis. `content/en/docs`, `content/id/docs`) ditemukan otomatis, dengan `en` sebagai lokal default/fallback.
5. **Kelas CSS Tanpa Prefiks:** KrewireCSS menggunakan kelas tanpa prefiks secara default.
6. **Toolchain Terpisah (Decoupled):** Workload Go terkompilasi bersih dengan `go build` standar tanpa memerlukan `krewire.yaml`.

---

## 2. Referensi Skema Lengkap

Berikut adalah skema kanonikal lengkap dari `krewire.yaml` beserta nilai default produksinya:

```yaml
# =============================================================================
# Konfigurasi Devtool Krewire (`krewire.yaml`)
# =============================================================================

# Identitas Proyek
project:
  name: "my-service"            # Pengidentifikasi proyek (dibaca oleh site loader)
  version: "v0.4.3"             # Versi semantik yang diinjeksikan sebagai `.Version` ke dalam halaman
  dirs:                         # Opsional: Menimpa lokasi direktori kanonikal
    web: "views"                # Template, layout, dan komponen
    public: "public"            # Aset statis mentah yang disajikan di /assets/
    internal: "internal"        # Paket domain privat
    cmd: "cmd"                  # Titik masuk executable

# Input Konten (level teratas)
input: "content"                # Direktori konten yang digunakan oleh pipeline book

# Pipeline Build Devtool
build:
  output: ".krewire/build"      # Direktori target output kompilasi
  base: "/"                     # URL dasar tempat situs disajikan
  include:                      # Pola glob untuk penyertaan konten
    - "**/*.md"
  exclude:                      # Pola glob untuk pengecualian
    - "**/README.md"
    - "**/readme.md"
  depends_on:                   # Perintah shell yang dijalankan sebelum build
    - "go generate ./..."

# Injeksi CSS/JS Otomatis (jenis site; aktif secara default)
auto_assets:
  enabled: true                 # Setel false untuk menautkan setiap aset secara manual di layouts/
  js_placement: "head"          # head (default, skrip first-paint) | body
  exclude:                      # Jangan pernah menginjeksi aset-aset ini secara otomatis
    - "*.min.css"
  order:                        # Menentukan urutan pemuatan aset tertentu
    "assets/theme.css":
      layer: "page"             # scoped | vendor | component | theme | book | page
  bundle: false                 # true menggabungkan CSS/JS ke dalam assets/krewire.{css,js}

# Pipeline Dokumentasi Book (book)
book:
  mount: "/docs/"               # Path mount dalam ruang URL output (mode hybrid)
  toc: true                     # Menghasilkan halaman daftar isi (table of contents) utama

# Runtime Klien WebAssembly
wasm:
  entry: "./wasm"               # Titik masuk paket utama untuk GOOS=js
  name: "runtime"               # Nama berkas modul wasm yang dihasilkan

# Skrip Task Runner Kustom
scripts:
  lint: "golangci-lint run ./..."
  fmt: "gofmt -s -w ."
  test: "go test -race -v ./..."
  seed: "go run cmd/seed/main.go"
```

---

## 3. Rincian Konfigurasi

### 3.1 Blok Proyek (`project:`)

Bagian `project:` mendefinisikan identitas dan perilaku workload:

- **`kind` (Opsional):** Menetapkan jenis arsitektur workload secara eksplisit. Jika dikosongkan/dihapus, `krew` otomatis mendeteksi tipe proyek dari struktur direktori melalui `shape.Detect`:
  - `site`: Terdeteksi dari adanya direktori `pages/` atau blok `ssg:` melalui konvensi direktori atau flag CLI.
  - `app`: Terdeteksi dari adanya berkas `main.go` atau folder `cmd/` dengan `func main()`.
  - `book`: Terdeteksi dari adanya direktori `content/`.
  - `worker`: Terdeteksi dari adanya blok konfigurasi `worker:`.
  - `service`: Terdeteksi dari adanya blok konfigurasi `service:`.
  - `gateway`: Terdeteksi dari adanya blok konfigurasi `gateway:`.
  - `infra`: Terdeteksi dari adanya blok konfigurasi `infra:`.
  - `cli`: Terdeteksi atau dideklarasikan untuk perkakas terminal / TUI.

  Proyek bootstrap sebelum perancangan kerangka (pre-scaffold) berada dalam status `pre-init`: `krew info` melaporkan penanda `pre-init` hingga `krew init` melengkapi varian perancah.

  **Progressive Pipeline:** Workload di Krewire bersifat aditif dan tidak membatasi evolusi proyek. Situs statis (`site`) dapat berkembang menjadi backend SSR (`app`) hanya dengan menambahkan berkas `main.go`—tanpa perlu menulis ulang komponen atau layout `.kiw` yang telah dibuat.

- **`dirs` (Opsional):** Memungkinkan penyesuaian tata letak direktori default jika mengintegrasikan Krewire ke dalam struktur repositori yang sudah ada.

---

### 3.2 Input Konten (`input:`)

- **`input`:** Direktori konten yang digunakan oleh pipeline buku dokumentasi (`book`). Nilai defaultnya adalah `content`. Dengan mengaktifkan `i18n:`, `krew build` me-resolve `content/<locale>/docs/` per lokal dan hanya beralih ke nilai ini jika lokal tidak ditemukan.

---

### 3.3 Blok Build (`build:`)

Mengatur lokasi penempatan artefak dan berkas konten mana yang diproses oleh pipeline:

- **`output`:** Direktori tempat penampungan berkas statis atau aset hasil kompilasi. Nilai defaultnya adalah `.krewire/build`. Binary `app`/`cli` yang dikompilasi ditempatkan di `<output>/bin/<nama proyek>`.
- **`base`:** Awalan URL dasar tempat aset dan halaman disajikan. Nilai defaultnya adalah `/`. Untuk situs yang di-hosting di bawah sub-path (misalnya `https://example.com/blog/`), atur `base: "/blog/"`.
- **`include` & `exclude`:** Pola glob yang mengatur manuskrip Markdown atau berkas konten mana yang diproses. Jika `include` tidak diatur, nilainya default ke `**/*.md`; jika `exclude` tidak diatur, defaultnya adalah mengabaikan `README.md`/`readme.md`. Daftar kosong akan menonaktifkan filter tersebut.
- **`depends_on`:** Perintah shell yang dijalankan secara berurutan sebelum proses build dimulai.
- **`outputs`:** Nama runtime ke direktori output, untuk proyek polyglot.

Kunci level teratas `output:` dan `base:` adalah alias warisan (legacy). Nilai `build.*` bertingkat akan diprioritaskan jika keduanya disetel, dan flag `--output` / `--base` mengesampingkan keduanya. Deklarasikan setiap nilai sekali saja — jangan mengulanginya di kedua tingkatan.

---

### 3.4 Port Dev Server (`dev:`)

Blok `dev:` mendeklarasikan port server pengembangan lokal:

```yaml
dev:
  port: 8080
```

Alamat listen diselesaikan dengan urutan prioritas berikut: flag `--addr`, lalu `runtime.port`, `dev.port`, `server.port`, kemudian `services[].port` pertama, dan terakhir `:8080`:

```bash
krew dev --addr :3000
krew serve --addr :3000
```

---

### 3.5 Blok Auto Assets (`auto_assets:`)

Berlaku untuk jenis workload `site`. Secara default, proses build menginjeksikan `<link rel="stylesheet">` ke dalam `<head>` dan `<script src>` ke dalam `<head>` untuk setiap berkas `.css`/`.js` di bawah `public/assets/`, ditambah stylesheet scoped yang dihasilkan `assets/style.css`. Layout tidak perlu mencantumkannya secara manual, dan tag yang Anda tulis sendiri tidak akan diduplikasi. Mekanisme cache busting menggunakan `?v=<versi proyek>`.

- **`enabled`:** `false` mengembalikan ke tag aset yang sepenuhnya manual.
- **`js_placement`:** `head` (default) menjaga agar skrip tema berjalan sebelum first paint; `body` menempatkannya di akhir elemen `<body>`.
- **`exclude`:** Nama aset, nama dasar (base name), atau glob yang tidak boleh diinjeksikan.
- **`order`:** Mengunci suatu aset ke layer cascade tertentu ketika posisi default tidak sesuai dengan proyek Anda. Nama layer yang tidak dikenali akan dilaporkan sebagai peringatan build (warning) dan urutan default tetap dipertahankan, sehingga kesalahan ketik dapat terlihat tanpa menggagalkan proses build.
- **`bundle`:** `true` menggabungkan CSS dan JS yang memenuhi syarat ke dalam `assets/krewire.css` dan `assets/krewire.js`, mengubah permintaan per-aset menjadi satu berkas untuk masing-masing tipe.

Aset **tidak** diinjeksikan secara alfabetis — urutan alfabetis dapat memuat konten buku sebelum utilitas yang seharusnya menimpanya. Aset dimuat berdasarkan urutan cascade, sehingga setiap layer dapat menimpa layer sebelumnya:

| Layer | Memuat |
| :--- | :--- |
| `scoped` | style yang dihasilkan dari `<style>` dalam komponen/layout |
| `vendor` | output pihak ketiga seperti CSS plugin (Tailwind) |
| `component` | styling pustaka komponen (Krewire UI) |
| `theme` | variabel tema dan penimpaan desain last-mile |
| `book` | styling pipeline konten (book) |
| `page` | penimpaan spesifik per-halaman — selalu terakhir |

```yaml
auto_assets:
  enabled: true
  js_placement: "body"
  exclude:
    - "vendor.js"
  order:
    "assets/theme.css":
      layer: "page"   # memindahkan tema ke posisi last-mile
```

---

### 3.6 Override Layout Buku

Untuk buku dokumentasi (`krew build --target book`), Anda dapat menyesuaikan navbar, sidebar, atau partial lainnya dengan menempatkan berkas override `*.tmpl` di dalam `views/layouts/` (atau `layouts/`):

- `views/layouts/navbar.tmpl` — Menyesuaikan tautan dan tombol navigasi atas.
- `views/layouts/sidebar.tmpl` — Menyesuaikan bagian sidebar dan tautan navigasi mobile.

`krew` menemukan `views/layouts/` secara otomatis tanpa perlu menambahkan entri tambahan di `krewire.yaml`.

---

### 3.7 Default Runtime Aplikasi

Aplikasi yang dibuat dengan `krewire.New(krewire.Config{...})` mengaktifkan **proteksi CSRF secara otomatis** untuk semua permintaan HTTP yang mengubah state (`POST`, `PUT`, `PATCH`, `DELETE`). Untuk layanan stateless atau read-only yang tidak menggunakan sesi cookie, nonaktifkan secara eksplisit:

```go
app := krewire.New(krewire.Config{
    Name:        "my-service",
    DisableCSRF: true,
})
```

---

### 3.8 Task Runner Scripts (`scripts:`)

Krewire menyertakan task runner terintegrasi, menghilangkan kebutuhan akan `Makefile` atau alat eksternal tambahan. Setiap tugas yang dideklarasikan dalam `scripts:` dapat dieksekusi langsung melalui `krew run <task>`:

```yaml
scripts:
  lint: "golangci-lint run ./..."
  audit: "go run cmd/security-audit/main.go"
  generate: "go generate ./..."
```

Menjalankan tugas tertentu:

```bash
krew run lint
krew run audit
```

Tugas dieksekusi menggunakan shell sistem operasi native (`sh -c` di Unix/macOS, `cmd /C` di Windows).

---

## 4. Variabel Lingkungan (Environment Variables)

Konfigurasi runtime dapat ditimpa menggunakan variabel lingkungan tanpa perlu mengubah `krewire.yaml`:

| Variabel | Nilai | Deskripsi |
| :--- | :--- | :--- |
| `KIW_ENV` | `local`, `production`, `testing` | Menetapkan profil lingkungan aktif. |
| `KIW_DEBUG` | `true`, `false`, `1`, `0` | Mengaktifkan logging debug dan diagnostik terperinci. |

Contoh:

```bash
KIW_ENV=production KIW_DEBUG=false krew run
```

---

## Langkah Berikutnya

Setelah konfigurasi Anda siap, lanjutkan ke [**2.5 Struktur Direktori →**](/getting-started/directory-structure) untuk mempelajari tata letak direktori standar bagi setiap jenis workload.
