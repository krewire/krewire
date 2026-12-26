---
title: "DSL (.kiw)"
description: "Panduan mendalam tentang bahasa templating komponen .kiw: YAML frontmatter, ekspresi kanonikal, control flow, CSS ber-scope, skrip klien, dan Markdown tersemat."
date: "2026-09-29"
---

# DSL (.kiw)

**DSL Komponen `.kiw`** (`pkg.krewire.com/go/kiw`) dimiliki oleh Krewire Libraries (`go/kiw`). Bahasa ini menghadirkan ergonomi Single-File Component (SFC) langsung ke ekosistem Go tanpa kerumitan build JavaScript. **Krewire UI** dibangun di atas view renderer dan DSL `.kiw` ini, dipadukan dengan **KrewireCSS** (`github.com/krewire/ui/css`, utilitas tanpa prefiks dan design tokens) serta **KrewireTS** (`github.com/krewire/ui/ts`, direktif reaktif tanpa prefiks dan dependensi, transisi enter/leave, serta scroll-reveal).

Setiap berkas `.kiw` merangkum metadata, markup, scoped style, dan interaksi sisi klien di dalam satu berkas yang mudah dibaca, yang dikompilasi menjadi pohon template Go berkinerja tinggi serta aset statis hanya dalam hitungan milidetik.

---

## 1. Anatomi Berkas `.kiw`

Sebuah komponen kanonikal `.kiw` terdiri dari empat bagian opsional yang terpisah:

```html
---
# 1. YAML Frontmatter
title: "User Profile"
layout: Base
roles: ["admin", "editor"]
---

<!-- 2. Body Template (.kiw DSL) -->
<article class="profile-card">
  <h2>{title}</h2>
  <p>Status: <Badge Variant="primary">Active</Badge></p>

  <!-- 3. Markdown Tersemat (Opsional) -->
  <markdown>
  ### Bio
  Pengembang fullstack yang antusias dengan **Go** dan rekayasa sistem.
  </markdown>
</article>

<!-- 4. Scoped CSS (Diisolasi Otomatis) -->
<style>
.profile-card {
  border: var(--pop-border, 2px solid #0B1F3B);
  border-radius: 12px;
  padding: 1.5rem;
  background: var(--bg-2, #f0ede5);
}
h2 {
  color: var(--primary, #39D353);
  margin-top: 0;
}
.badge {
  font-weight: bold;
  text-transform: uppercase;
}
</style>

<!-- 5. Skrip Klien (Diekstraksi Otomatis) -->
<script hydrate="idle">
console.log("Profile card mounted and active.");
</script>
```

---

## 2. YAML Frontmatter

Bagian atas dari setiap halaman atau berkas layout dapat mendeklarasikan frontmatter yang dibatasi oleh tiga tanda hubung (`---`). Frontmatter diparsing ke dalam struktur data Go bertipe melalui `gopkg.in/yaml.v3`:

```yaml
---
title: "Panduan Dokumentasi"
description: "Pelajari cara membangun portal dokumentasi."
layout: Base
date: "2026-09-29"
draft: false
tags:
  - golang
  - architecture
author:
  name: "Tim Krewire"
  email: "team@krewire.com"
---
```

### Kunci Frontmatter Khusus:

| Kunci | Tujuan | Digunakan Di |
| :--- | :--- | :--- |
| `title` | Judul halaman yang diinjeksikan ke dalam tag `<title>` layout dan header OpenGraph. | `pages/` |
| `layout` | Nama pembungkus layout di dalam `layouts/` (misalnya `layout: Base` membungkus dengan `layouts/Base.kiw`). | `pages/` |
| `description` | Deskripsi meta untuk mesin pencari dan kartu media sosial. | `pages/` |
| `draft` | Jika disetel ke `true`, halaman tidak akan dimasukkan ke dalam build produksi. | `pages/` |
| `date` | Timestamp publikasi atau modifikasi berformat ISO 8601. | `pages/`, `content/` |

Semua kunci kustom yang dideklarasikan dalam frontmatter dapat diakses langsung di dalam ekspresi template: `{title}`, `{tags}`, `{author.Name}`.

### Ekspresi &amp; Control Flow Kanonikal `.kiw`

```html
<!-- Penggabungan class dinamis dengan default bernama -->
<a class="{class("btn", variant: "primary", size: "md", class)}"
   rel?={rel ? rel : target ? 'noopener' : ''}>
  {title ?? "Untitled"}
</a>

<!-- Bracket indexing & nullish coalescing -->
<a href="/courses/{course.Lessons[0].Slug}">Mulai kursus</a>

<!-- Kondisional & loop berbasis tag -->
<if={user != nil && count > -1}>
  <Badge Variant="success">Active</Badge>
<else>
  <Badge Variant="neutral">Guest</Badge>
</if>

<for item in={items}>
  <li>{item.Name}</li>
</for>
```

---

## 3. Body Template & Ekspresi

Body dari berkas `.kiw` dikompilasi ke `html/template` standar Go dengan escaping HTML sadar konteks untuk mencegah Cross-Site Scripting (XSS) secara default.

### Ekspresi Umum:

#### Interpolasi Data
Gunakan kurung kurawal tunggal untuk path data dan pemanggilan fungsi:
```html
<h1>{title}</h1>
<p>Penulis: {author.name}</p>
<a href={url('docs', '/getting-started')}>Dokumentasi</a>
```

Sintaksis kurung kurawal ganda Go template (`{{.Title}}`) tetap didukung bila diperlukan.

#### Render Bersyarat (Conditional Rendering)
```html
<if={user.isAdmin}>
  <a href="/admin/dashboard" class="btn btn-danger">Admin Panel</a>
<else if={user.isSubscriber}>
  <span class="badge">Subscriber</span>
<else>
  <a href="/signup" class="btn">Daftar Sekarang</a>
</if>
```

#### Looping pada Slice dan Map
```html
<ul class="tag-list">
  <for tag, i in={tags}>
    <li class="tag-item">{i}: {tag}</li>
  </for>
</ul>
```

Di dalam `<for>`, variabel loop otomatis dikenali pada interpolasi, direktif `class:*`, atribut opsional, komponen anak, dan prop punned (sementara field luar tetap dapat diakses).

#### Operator & Ekspresi Ternary
Operator infiks (`==`, `===`, `!=`, `!==`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!`), kutip ter-escape, serta ternary bersarang didukung langsung di dalam ekspresi:

```html
<if={status === 'ok' && count > 0}>
  <aside role="{role ? role : variant == 'error' ? 'alert' : 'note'}">Siap</aside>
</if>
```

#### Direktif Class & Atribut Opsional
Aktifkan class CSS bersyarat dan atribut HTML opsional secara ringkas:

```html
<button type="button" class="btn" class:is-active={active} disabled?={busy}>
  {label}
</button>
<a data-mode?={active ? 'on' : 'off'}>Toggle</a>
```

Komentar HTML (`<!-- ... -->`) dipertahankan apa adanya saat kompilasi dan dilewati oleh linter.

#### Helper Komposisi Kelas (`class`)
Untuk meringkas blok modifikasi bersyarat yang panjang di dalam atribut class tanpa melewati escaping kontekstual HTML:

```html
<!-- Mengomposisikan token dasar + modifier bersyarat + prop class tambahan -->
<a href="{href}" class="{class("btn", variant: "primary", size: "md", class)}">
  {body}
</a>
```

Helper `class` secara otomatis menangani resolusi prefix (misalnya `btn-primary`, `btn-md`), kembali ke nilai default saat props kosong atau diabaikan, merapikan spasi (whitespace), dan mengembalikan string polos sehingga escaping atribut standar `html/template` tetap terjaga dengan ketat.

#### Injeksi Konten Layout
Pada komponen layout (`layouts/*.kiw`), konten halaman yang telah dirender diinjeksikan menggunakan direktif `{content}`:

```html
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>{title}</title>
</head>
<body>
  <header><Header /></header>
  <main id="main">
    {content}
  </main>
  <footer><Footer /></footer>
</body>
</html>
```

Tidak diperlukan tag `<link>` atau `<script>` manual untuk CSS/JS situs: setiap berkas di `public/assets/` yang berakhiran `.css` atau `.js` akan diinjeksikan secara otomatis — stylesheet ke dalam `<head>`, skrip ke dalam `<head>` — dengan kueri cache-busting `?v=<version>` yang diambil dari versi proyek. Menulis tag secara manual tetap didukung; pipeline tidak akan menduplikasi aset yang sudah Anda tautkan sendiri. Lihat `auto_assets:` di [konvensi *zero-configuration*](./04-configuration.md) untuk mematikan injeksi atau mengecualikan berkas tertentu.

---

## 4. Komposisi Komponen yang Dapat Digunakan Kembali

Komponen dapat diinstansiasi secara dinamis di dalam halaman, layout, atau komponen lainnya menggunakan tag komponen kustom. Sumbernya mencakup file lokal di `components/`, paket mandiri yang dipasang di `./.krewire/`, dan komponen yang diimpor sebagai modul Go (misalnya `github.com/krewire/ui`, tersedia sebagai `@krewire/ui`):

```html
<!-- Pemanggilan berbasis tag dengan atribut sebagai props -->
<Button Variant="primary" Href="/docs/getting-started">Mulai Sekarang</Button>
<Alert Type="warning" Message="Pembaruan sistem sedang berlangsung" />
```

Gunakan tag komponen PascalCase (misal: `<ComponentName />`) untuk seluruh komponen turunan.

### 4.1 Komponen Majemuk (Notasi Titik / Compound)

Komponen dapat diorganisasikan ke dalam subdirektori dan dipanggil menggunakan notasi majemuk bertitik:

```html
<Card>
  <Card.Header title="Status Deployment" />
  <Card.Body>
    <p>Semua layanan mikro beroperasi normal.</p>
  </Card.Body>
  <Card.Footer>
    <Button Variant="ghost">Tutup</Button>
  </Card.Footer>
</Card>
```

Scaffold komponen majemuk langsung menggunakan CLI:
```bash
krew make component Card.Header     # menghasilkan components/Card/Header.kiw
krew make component Card.Body       # menghasilkan components/Card/Body.kiw
krew make component Card.Footer     # menghasilkan components/Card/Footer.kiw
```

### 4.2 Komponen Bernamespace & Vendor

Paket antarmuka pengguna yang dipasang dari `./.krewire/` atau design system bawaan dapat dipanggil menggunakan sintaks namespace titik dua:

```html
<ui:Button variant="primary">Jalankan</ui:Button>
<acme:MetricCard label="Permintaan Aktif" value=1420 />
```

### 4.3 Slot Outlet & Konten Cadangan (Fallback)

Konten anak yang diteruskan di dalam tag berpasangan mengisi slot default (`{body}`). Komponen dapat mendeklarasikan outlet slot bernama dengan konten cadangan default yang dirender secara otomatis bila pemanggil tidak menyediakan konten:

```html
<!-- components/Card/Header.kiw -->
<div class="card-header">
  <slot name="title">
    <h3>Judul Header Default</h3>
  </slot>
  <slot name="actions"></slot>
</div>
```

Pemanggil dapat menyediakan konten slot menggunakan `<template slot="...">`, `<div slot="...">`, atau `<slot:...>`. Nama slot kebab-case dan snake_case (seperti `card-header`) dipetakan otomatis ke field template yang sesuai (`.CardHeader`):

```html
<Card.Header>
  <template slot="title">Metrik Klaster Kustom</template>
  <template slot="actions">
    <Button size="sm">Segarkan</Button>
  </template>
</Card.Header>
```

### 4.4 Inline Snippet & Makro Lokal

Fragmen template yang dapat digunakan kembali dapat dideklarasikan dan dirender di dalam berkas `.kiw` yang sama tanpa perlu membuat berkas eksternal:

```html
{#snippet userBadge(name, role)}
  <span class="badge {role}">{name}</span>
{/snippet}

<div class="team-roster">
  {@render userBadge("Alice", "admin")}
  {@render userBadge("Bob", "contributor")}
</div>
```

Snippet dikonversi secara bersih ke dalam definisi dan pemanggilan template Go ber-scope.

### 4.5 Impor Komponen Deklaratif

Komponen dapat mendeklarasikan impor di dalam blok `<script>` atau frontmatter:

```html
<script>
  import Header from './Header.kiw';
  import { Badge } from '@krewire/ui';
</script>

<Header />
<Badge variant="success">Online</Badge>
```

### 4.6 Paket Komponen Mandiri (`.kpkg`)

Pustaka komponen yang dapat digunakan kembali dapat didistribusikan dan dipasang sebagai paket mandiri tanpa dependensi npm:

- **Manifest (`components.json`)**: Mendeklarasikan metadata paket, pemetaan komponen yang diekspor, dan stylesheet.
- **Format Arsip (`.kpkg`)**: Arsip tarball gzipped dengan verifikasi integritas SHA-256.
- **Direktori Pemasangan (`./.krewire/`)**: Repositori paket proyek lokal.

```bash
krew pkg init @acme/ui              # Men-scaffold direktori paket dengan components.json
krew pkg pack ./acme-ui             # Mengemas ke arsip acme-ui-0.1.0.kpkg
krew pkg add ./acme-ui-0.1.0.kpkg   # Memasang ke ./.krewire/acme-ui
krew pkg list                       # Menampilkan daftar paket dan komponen yang diekspor
```

Stylesheet yang dideklarasikan di `components.json` (`styles: "./styles/theme.css"`) secara otomatis dikompilasi dan disuntikkan ke dalam pipeline aset situs.

### Contoh: Komponen dengan Props Ber-Scope

Definisikan `components/Alert.kiw`:

```html
<div class="alert alert-{{.Type}}">
  <span class="icon">ℹ</span>
  <div class="message">{{.Message}}</div>
</div>

<style>
.alert {
  display: flex;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 8px;
}
.alert-info { background: #e0f2fe; color: #0369a1; }
.alert-warning { background: #fef3c7; color: #92400e; }
</style>
```

Instansiasi `Alert` di dalam `pages/index.kiw`:

```html
<Alert Type="warning" Message="Pemeliharaan dijadwalkan malam ini pukul 23:00 UTC" />
```

### Island Architecture & Hidrasi Sisi Klien

Krewire mengimplementasikan **Island Architecture** (`runtime/mount` dan `runtime/boot`) yang memungkinkan hidrasi sisi klien secara selektif untuk komponen interaktif, sementara bagian halaman lainnya tetap berupa HTML statis 100% tanpa JavaScript.

Anda mendeklarasikan perilaku hidrasi menggunakan direktif `client:*` langsung pada tag komponen:

```html
<!-- Hidrasi langsung saat halaman dimuat -->
<Counter client:load initial=0 />

<!-- Hidrasi setelah thread utama browser menganggur/idle (requestIdleCallback) -->
<SearchDialog client:idle placeholder="Cari dokumentasi..." />

<!-- Hidrasi hanya ketika elemen masuk ke dalam viewport (IntersectionObserver) -->
<CommentThread client:visible threadId="kw-99" />
```

**Cara Kerjanya:**

1. **Server Rendering (SSR/SSG)**: Selama proses build, Krewire me-render komponen menjadi HTML dan membungkusnya dalam wadah penanda ringan (`data-kui-mount="Counter" data-kui-hydrate="load" data-kui-props='{"initial":0}'`).
2. **Pratinjau Instan**: Browser menampilkan konten lengkap dengan segera tanpa adanya pergeseran tata letak (CLS: 0).
3. **Hidrasi Progresif**: Runtime WebAssembly Krewire (`runtime`) memindai penanda mount, menginisialisasi fiber VDOM dengan DOM yang sudah ada, dan memasang event reaktif tanpa me-render ulang teks server.

---

## 5. CSS Ber-Scope Otomatis

Style yang didefinisikan di dalam blok `<style>` secara **otomatis diisolasi ke komponen terkait** pada saat proses build. Anda tidak perlu khawatir tentang tabrakan nama class CSS.

### Cara Kerja Scoping:

1. Saat mem-parsing komponen (misalnya `components/Card.kiw`), Krewire menyisipkan atribut unik ke elemen root komponen:

   ```html
   <div class="card" data-kui-component="Card">...</div>
   ```

2. Kompiler CSS (`web/ssg`) menulis ulang selektor Anda agar terikat ketat pada scope komponen tersebut:

   ```css
   /* CSS yang Anda tulis */
   .card { padding: 20px; }
   h3 { font-size: 1.25rem; }

   /* Output CSS yang dikompilasi di assets/style.css */
   [data-kui-component="Card"] .card, [data-kui-component="Card"].card { padding: 20px; }
   [data-kui-component="Card"] h3, [data-kui-component="Card"]h3 { font-size: 1.25rem; }
   ```

3. Semua style komponen digabungkan dan diminifikasi menjadi satu berkas `assets/style.css`, menghilangkan permintaan CSS yang memblokir rendering halaman.

---

## 6. Skrip Klien & Direktif Hidrasi

Skrip di dalam tag `<script>` diekstraksi dari HTML dan dikompilasi menjadi berkas aset JavaScript statis. Ini menjamin Pemisahan Tanggung Jawab (Separation of Concerns) yang bersih serta kepatuhan ketat pada Kebijakan Keamanan Konten (Content Security Policy - CSP) tanpa risiko eksekusi skrip inline.

```html
<script hydrate="visible">
  const button = document.querySelector(".btn-interactive");
  button.addEventListener("click", () => {
    console.log("Tombol diklik!");
  });
</script>
```

### Tingkatan Hidrasi (Atribut `hydrate`):

| Direktif Hidrasi | Waktu Eksekusi | Kasus Penggunaan Ideal |
| :--- | :--- | :--- |
| `hydrate="load"` *(default)* | Dieksekusi langsung saat DOM dimuat (`DOMContentLoaded`). | Menu navigasi, toggle UI penting, pengubah tema. |
| `hydrate="idle"` | Dieksekusi saat thread utama browser menganggur (`requestIdleCallback`). | Analitik, telemetri non-kritis, widget latar belakang. |
| `hydrate="visible"` | Dieksekusi hanya saat elemen memasuki viewport (`IntersectionObserver`). | Carousel gambar, grafik interaktif yang dimuat malas (lazy-loaded), kolom komentar. |

---

## 7. Markdown Tersemat

Untuk bagian yang berfokus pada konten tekstual, Anda dapat menulis Markdown native langsung di dalam komponen `.kiw` menggunakan tag `<markdown>`:

```html
<section class="changelog">
  <h2>Catatan Rilis</h2>
  <markdown>
  ### Versi 0.1.0 (Rilis Perdana)
  - **Pustaka:** Arsitektur pustaka modular inti.
  - **Krew CLI:** Scaffolding, dev server, dan pipeline build.
  - **Nol Bloat:** 100% pustaka standar Go, nol dependensi npm.
  </markdown>
</section>
```

Kompiler Krewire secara otomatis mengonversi blok Markdown menjadi HTML yang bersih dan tersanitasi pada waktu build menggunakan `ui/kiw` dan `markdown`.

---

## 8. Helper Bawaan & Internasionalisasi (i18n)

Krewire menyediakan fungsi-fungsi helper template bawaan:

| Helper | Sintaksis | Deskripsi |
| :--- | :--- | :--- |
| Tag Komponen | `<Name />` | Me-render komponen turunan menggunakan sintaksis mirip JSX. |
| `<ComponentName />` | `<Button variant="primary" />` | Me-render komponen turunan dengan atribut bertipe dan slot opsional. |
| `url` | `{url('docs', '/start')}` / `{url('/about')}` | Menyelesaikan URL eksternal, path lokal sadar `BasePath`, atau URL layanan terkonfigurasi (`<SERVICE>_URL`, `APP_URL`, `APP_BASE_DOMAIN`). Menolak skema tidak aman (`javascript:`, `data:`, `vbscript:`). |
| `asset` | `{asset('app.js')}` | Menyelesaikan path aset terhadap manifest build, menormalisasi awalan `/` atau `assets/`, dan menghormati `ASSET_URL`/`ASSETS_URL` atau `BasePath`. |
| `route` | `{route('blog.post', 'slug', 'hello')}` | Memperluas pola route bernama (`{param}` atau `:param`), mempertahankan query/fragment, dan menerapkan `BasePath`. |
| `t` / `translate` | `{{t "home.welcome"}}` | Menerjemahkan kunci menggunakan bundle bahasa yang aktif (`lang/*.json`). |
| `tLocale` | `{{tLocale "id" "home.welcome"}}` | Menerjemahkan kunci untuk lokal tertentu. |
| `locales` | `{{locales}}` | Mengembalikan daftar semua kode bahasa yang dikonfigurasi. |

---

## 9. Formatting, Linting & Pemeriksaan Kualitas

Jalankan `krew fmt` untuk memeriksa format `.kiw` (atau `krew fmt --write` untuk memformat langsung dengan indentasi 2 spasi, akhir baris LF, serta mempertahankan frontmatter dan blok `<style>`/`<script>`/`<markdown>`). Gunakan `--go=false` untuk memformat berkas `.kiw` saja.

Jalankan `krew lint` untuk memvalidasi frontmatter `.kiw`, keseimbangan blok (`<if>`/`</if>`, `<for>`/`</for>`), sintaks deprecated, dan kualitas penulisan:

| Kode | Pemeriksaan | Perbaikan |
| :--- | :--- | :--- |
| `KIW-A11Y-001` | `<img>` tanpa atribut `alt` | Tambahkan `alt="deskripsi"` atau `alt=""` untuk gambar dekoratif. |
| `KIW-HTML-001` | Atribut `id` statis duplikat dalam satu template | Pastikan nilai `id` elemen unik. |
| `KIW-HTML-002` | `<button>` tanpa atribut `type` eksplisit | Tambahkan `type="button"`, `type="submit"`, atau `type="reset"`. |
| `KIW-SEC-001` | `<a target="_blank">` tanpa `rel="noopener"` | Tambahkan `rel="noopener noreferrer"`. |

---

## Langkah Berikutnya

Setelah Anda menguasai DSL `.kiw` dan sistem komponen Krewire:

- Pelajari matriks [**1.3 Workload Krewire →**](/overview/krewire-workloads) untuk melihat bagaimana `.kiw` mendukung situs statis, buku, dan aplikasi web.
- Kembali ke [**2. Indeks Memulai (Getting Started) →**](/getting-started).
