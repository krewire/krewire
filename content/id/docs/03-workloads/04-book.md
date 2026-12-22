---
title: "Buku Dokumentasi (book)"
description: "Kompilasi manuskrip Markdown menjadi portal dokumentasi berbentuk buku yang responsif dengan engine book bawaan Krewire, pengurutan bab otomatis, pencarian, dan tema."
date: "2026-12-22"
---

# Buku Dokumentasi (`book`)

Workload **`book`** mengompilasi folder-folder manuskrip Markdown menjadi portal dokumentasi yang terstruktur, responsif, dan berbentuk buku.

Ditenagai oleh engine bawaan Krewire **`book`**, engine buku beroperasi tanpa dependensi eksternal apa pun dan mengompilasi ratusan halaman dokumentasi menjadi HTML statis dalam waktu kurang dari **15 milidetik**.

---

## Karakteristik Arsitektur

1. **Pustaka Standar Go Murni:** Tanpa script npm, tanpa runtime Python, dan tanpa dependensi Node.js.
2. **Pengurutan Bab Otomatis:** File dan direktori dengan awalan numerik (`01-overview`, `02-guide`) secara otomatis diubah menjadi bab dan sub-bab bernomor dengan URL slug yang rapi.
3. **Navigasi & Pencarian Responsif:** Dilengkapi sidebar yang dapat dilipat, filter pencarian bab instan, pintasan navigasi keyboard (`/` untuk mencari), dan breadcrumb.
4. **Penulisan Langsung Instan (Live Authoring):** `krew dev` atau `krew serve` menyediakan server HTTP lokal yang merender ulang file Markdown secara dinamis saat browser dimuat ulang.
5. **Tema Gelap & Terang:** Pengalih tema bawaan dengan deteksi preferensi OS otomatis dan persistensi `localStorage`.

---

## Scaffolding Proyek `book`

```bash
krew new my-book --book
cd my-book
```

Tata letak direktori:

```text
my-book/
└── content/              # File manuskrip dokumentasi
    ├── 01-introduction/
    │   ├── index.md      # Ikhtisar Bab 1
    │   ├── 01-welcome.md # Sub-bab 1.1
    │   └── 02-setup.md   # Sub-bab 1.2
    ├── 02-architecture/
    │   ├── index.md      # Ikhtisar Bab 2
    │   └── 01-layers.md  # Sub-bab 2.1
    └── 03-api/
        └── index.md      # Ikhtisar Bab 3
```

---

## Aturan Pengurutan Bab

Engine buku menggunakan aturan penamaan deterministik untuk menghasilkan navigasi yang ramah pengguna:

| Directory or File Name | Number | Slug | Display Title |
| :--- | :--- | :--- | :--- |
| `01-introduction` | 1 | `introduction` | `1. Introduction` |
| `01-welcome.md` | 1.1 | `welcome` | `1.1 Welcome to the Guide` |
| `02-getting-started` | 2 | `getting-started` | `2. Getting Started` |
| `01-installation.md` | 2.1 | `installation` | `2.1 Installation` |

> [!NOTE]
> Judul diekstraksi secara otomatis dari `# Heading` pertama di setiap file Markdown. Jika tidak ada heading, slug akan diformat sebagai judul.

---

## Dukungan Frontmatter

Compiler buku menerima blok frontmatter YAML, sehingga file manuskrip dapat digunakan bersama dengan koleksi SSG secara mulus:

```markdown
---
title: "Panduan Instalasi"
description: "Cara menyiapkan toolchain di Linux dan macOS"
date: "2026-12-22"
---

# Panduan Instalasi

Ikuti petunjuk di bawah untuk menginstal binary...
```

Frontmatter akan dihapus otomatis sebelum perenderan Markdown untuk memastikan keluaran HTML yang bersih.

---

## Konfigurasi (`krewire.yaml`)

```yaml
project:
  name: "ecosystem-docs"
  version: "v0.4.3"

# Direktori sumber manuskrip markdown
input: "content"

build:
  output: ".krewire/build"
  base: "/"
```

---

## Kustomisasi Layout

Secara default, setiap buku sudah dilengkapi navbar responsif, sidebar yang dapat dilipat, filter pencarian, dan pengalih tema gelap/terang — tanpa perlu berkas template tambahan.

Jika Anda ingin menyesuaikan bilah navigasi atas atau struktur sidebar, tempatkan berkas override partial Go `html/template` di dalam `views/layouts/` (atau `layouts/`):

- `views/layouts/navbar.tmpl` — Harus mendefinisikan `{{define "navbar"}}...{{end}}`.
- `views/layouts/sidebar.tmpl` — Harus mendefinisikan `{{define "sidebar"}}...{{end}}`.

`krew build --target book` akan mendeteksi berkas-berkas ini secara otomatis.

### Contoh Minimal `navbar.tmpl`

```html
{{define "navbar"}}
<header class="topbar">
  <nav class="container">
    <a class="brand" href="{{if .HomeURL}}{{.HomeURL}}{{else}}{{.BasePath}}{{end}}">
      <span class="brand-text">{{.Book.Title}}</span>
    </a>
    <div class="nav-links">
      <a class="nav-link" href="{{.BasePath}}">Docs</a>
      <a class="nav-link" href="https://github.com/your-org/your-repo" target="_blank" rel="noopener">GitHub</a>
    </div>
    <div class="topbar-actions">
      {{if .Theme}}{{.Theme.Button}}{{end}}
    </div>
  </nav>
</header>
{{end}}
```

### Variabel Template yang Tersedia

| Variabel | Tipe | Deskripsi |
| :--- | :--- | :--- |
| `.BasePath` | `string` | Path URL dasar buku (mis. `/` atau `/id/`). |
| `.HomeURL` | `string` | URL beranda opsional untuk logo brand. |
| `.Locale` | `string` | Kode lokal aktif (mis. `en`, `id`). |
| `.Book` | `*Book` | Metadata buku (`Title`, `Description`, dll.). |
| `.Chapter` | `*Chapter` | Data bab aktif pada halaman bab. |
| `.Toc` | `[]tocEntry` | Pohon daftar isi bersarang untuk sidebar. |
| `.Crumbs` | `[]crumb` | Item breadcrumb untuk halaman saat ini. |
| `.NavLinks` | `[]Link` | Daftar tautan navigasi opsional. |
| `.FooterText` | `string` | Teks footer opsional. |
| `.Version` | `string` | Versi proyek. |
| `.Theme` | `*Theme` | Helper tema yang menyediakan `{{.Theme.Button}}`. |
| `.StepIndex` / `.TotalSteps` | `int` | Indeks langkah aktif dan total langkah untuk pelacakan progres. |
| `.ProgressKey` | `string` | Kunci `localStorage` untuk menyimpan progres belajar. |
| `.CurrentLink` | `string` | Path URL kanonikal halaman aktif. |
| `.Stylesheet` / `.Script` | `string` | URL bundle CSS dan JS Krewire UI yang telah di-resolve. |

---

## Penggunaan CLI Bawaan (`krew`)

Build dan sajikan buku Anda langsung dengan `krew`:

```bash
# Build buku ke direktori output
krew build

# Sajikan buku secara lokal dengan live re-rendering
krew serve
```
