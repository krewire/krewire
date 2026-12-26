---
title: "Katalog Komponen UI"
description: "Katalog referensi komprehensif untuk seluruh 66 Single-File Component (.kiw) Code Garden / Modern Krewire UI."
date: "2026-11-09"
---

# Katalog Komponen Krewire UI

Selamat datang di **Katalog Komponen Krewire UI (`kui`)**.

Krewire UI menyediakan **66 komponen Code Garden / Modern aksesibel tanpa dependensi** yang dibangun secara native untuk ekosistem Krewire. Komponen dapat diimpor langsung sebagai modul domain terversi (`@krewire/ui`), digunakan sebagai widget Go bertipe, atau di-eject secara lokal bila diperlukan kustomisasi kode sumber penuh.

---

## Pratinjau Langsung

Tujuh komponen inti memiliki pratinjau interaktif: [`Button`](/id/web/components/button), [`Badge`](/id/web/components/badge), [`Input`](/id/web/components/input), [`Card`](/id/web/components/card), [`Modal`](/id/web/components/modal), [`Tabs`](/id/web/components/tabs), dan [`Alert`](/id/web/components/alert). Setiap halaman menampilkan komponen asli dalam tema terang dan gelap dengan pilihan varian dan ukuran, dan [playground komponen](/web/) menampilkan ketujuhnya sekaligus.

---

## Kategori Komponen

### Navigasi & Struktur

- [**`<Navbar />`**](/id/web/components/navbar) — Header aplikasi utama dengan logo brand, tautan navigasi, dan pemicu drawer.
- [**`<NavMenu />`**](/id/web/components/nav-menu) — Menu navigasi horizontal dengan menu dropdown interaktif.
- [**`<Sidebar />`**](/id/web/components/sidebar) — Bilah navigasi samping collapsible untuk dokumentasi dan dasbor aplikasi.
- [**`<SideMenu />`**](/id/web/components/side-menu) — Daftar navigasi vertikal untuk bilah samping administratif.
- [**`<Breadcrumb />`**](/id/web/components/breadcrumb) — Navigasi jejak hierarkis yang menunjukkan lokasi halaman saat ini.
- [**`<BreadcrumbItem />`**](/id/web/components/breadcrumb-item) — Segmen individual di dalam jejak navigasi breadcrumb.
- [**`<Tabs />`**](/id/web/components/tabs) — Pengalih konten bertab yang aksesibel dengan dukungan status aktif persisten.
- [**`<Pagination />`**](/id/web/components/pagination) — Bilah navigasi halaman dengan tombol sebelum, sesudah, dan tautan angka.
- [**`<Drawer />`**](/id/web/components/drawer) — Panel geser mulus (*drawer*) untuk navigasi mobile dan panel samping.
- [**`<Hamburger />`**](/id/web/components/hamburger) — Tombol menu hamburger 3 baris teranimasi untuk membuka drawer mobile.
- [**`<Brand />`**](/id/web/components/brand) — Logo brand ekosistem lengkap dengan lambang ikon dan badge versi.
- [**`<Head />`**](/id/web/components/head) — Penyuntik tag head standar untuk metadata, OpenGraph, dan favicon.
- [**`<Footer />`**](/id/web/components/footer) — Footer situs multi-kolom komprehensif dengan brand, tautan navigasi, dan hak cipta.

### Aksi & Tombol

- [**`<Button />`**](/id/web/components/button) — Tombol interaktif inti dengan varian primary, secondary, accent, outline, dan ghost.
- [**`<ButtonGroup />`**](/id/web/components/button-group) — Kelompok tombol bersambung dengan border terpadu dan status aktif.
- [**`<Dropdown />`**](/id/web/components/dropdown) — Menu dropdown tanpa dependensi yang dibangun di atas elemen native details dan summary.
- [**`<ActionMenu />`**](/id/web/components/action-menu) — Menu dropdown aksi kontekstual ringkas untuk baris tabel dan kartu.
- [**`<Link />`**](/id/web/components/link) — Tautan hiperteks aksesibel dengan transisi garis bawah dan keamanan target.
- [**`<Toggle />`**](/id/web/components/toggle) — Sakelar toggle biner untuk pengubahan pengaturan secara langsung.
- [**`<ThemeSwitch />`**](/id/web/components/theme-switch) — Tombol pengalih tema gelap dan terang dengan penyimpanan otomatis di localStorage.
- [**`<LangSwitch />`**](/id/web/components/lang-switch) — Tombol pengalih bahasa untuk aplikasi multi-bahasa internasional.

### Umpan Balik & Status

- [**`<Alert />`**](/id/web/components/alert) — Banner pemberitahuan kontekstual dengan status info, success, warning, dan error.
- [**`<Banner />`**](/id/web/components/banner) — Bilah pengumuman tingkat atas yang mencolok dengan tombol penutup.
- [**`<Toast />`**](/id/web/components/toast) — Notifikasi mengambang ringan (*toast*) dengan pewaktu tutup otomatis.
- [**`<Badge />`**](/id/web/components/badge) — Lencana mikro pil dengan varian warna untuk tag, jumlah, dan status indikator.
- [**`<Tag />`**](/id/web/components/tag) — Label kata kunci yang dapat dihapus atau diklik dengan varian warna.
- [**`<Progress />`**](/id/web/components/progress) — Indikator bilah progres kemajuan berstatus pasti maupun indeterminat.
- [**`<Spinner />`**](/id/web/components/spinner) — Pemutar loader SVG teranimasi yang aksesibel untuk operasi yang sedang berjalan.
- [**`<Skeleton />`**](/id/web/components/skeleton) — Placeholder kilau teranimasi saat memuat konten asinkron.
- [**`<Empty />`**](/id/web/components/empty) — Placeholder status kosong dengan ikon ilustrasi, pesan, dan tombol aksi.
- [**`<Callout />`**](/id/web/components/callout) — Kotak catatan berbingkai untuk tips, peringatan, dan catatan dokumentasi.

### Tampilan Data & Konten

- [**`<Card />`**](/id/web/components/card) — Permukaan kartu terangkat dengan slot header, media, isi, dan footer.
- [**`<Stat />`**](/id/web/components/stat) — Kartu metrik indikator kinerja utama (KPI) dengan angka dan indikator tren.
- [**`<Table />`**](/id/web/components/table) — Tabel data responsif dengan gaya bergaris, bingkai, dan sorot baris.
- [**`<Accordion />`**](/id/web/components/accordion) — Panel konten lipat buka-tutup dengan aksesibilitas keyboard lengkap.
- [**`<Collapse />`**](/id/web/components/collapse) — Kontainer lipat tunggal untuk menampilkan atau menyembunyikan konten.
- [**`<Timeline />`**](/id/web/components/timeline) — Garis waktu kronologis vertikal untuk jejak aktivitas dan riwayat peristiwa.
- [**`<CodeWindow />`**](/id/web/components/code-window) — Jendela pratinjau kode bergaya macOS dengan tombol traffic light dan tombol salin.
- [**`<Terminal />`**](/id/web/components/terminal) — Pratinjau terminal interaktif baris tunggal dengan tombol salin perintah.
- [**`<Code />`**](/id/web/components/code) — Cuplikan kode monospace sebaris dengan style kontras tinggi.
- [**`<Avatar />`**](/id/web/components/avatar) — Avatar profil pengguna yang menampilkan gambar dengan inisial cadangan otomatis.
- [**`<Kbd />`**](/id/web/components/kbd) — Indikator visual tombol keyboard untuk pintasan dan tombol hotkey.
- [**`<Divider />`**](/id/web/components/divider) — Garis pemisah horizontal atau vertikal dengan label teks opsional.
- [**`<Heading />`**](/id/web/components/heading) — Pembungkus tipografi heading semantik dari h1 hingga h6.
- [**`<Text />`**](/id/web/components/text) — Pembungkus tipografi untuk teks paragraf isi, teks pengantar, dan teks diredam.
- [**`<List />`**](/id/web/components/list) — Kontainer daftar berurutan dan tak berurutan dengan penataan rapi.
- [**`<Ecosystem />`**](/id/web/components/ecosystem) — Komponen grid interaktif untuk menampilkan arsitektur 11 repositori Krewire.

### Formulir & Masukan

- [**`<Form />`**](/id/web/components/form) — Pembungkus formulir aksesibel dengan method spoofing dan status pengiriman.
- [**`<Input />`**](/id/web/components/input) — Kolom input teks standar dengan label mengambang, status error, dan teks bantuan.
- [**`<SearchInput />`**](/id/web/components/search-input) — Kolom input pencarian khusus dengan ikon cari dan tombol hapus instan.
- [**`<Select />`**](/id/web/components/select) — Kolom pilihan dropdown select bergaya native.
- [**`<Textarea />`**](/id/web/components/textarea) — Kolom input teks multi-baris dengan dukungan penyesuaian ukuran otomatis.
- [**`<Checkbox />`**](/id/web/components/checkbox) — Kotak centang aksesibel berkontras tinggi dengan border halus modern.
- [**`<Radio />`**](/id/web/components/radio) — Tombol radio pilihan tunggal dengan bulatan bergaya modern.
- [**`<Slider />`**](/id/web/components/slider) — Input bilah geser rentang angka dengan gelembung nilai dinamis.

### Lapisan Mengambang & Dialog

- [**`<Modal />`**](/id/web/components/modal) — Dialog modal aksesibel yang dibangun di atas elemen native dialog HTML dengan efek glassmorph.
- [**`<Popover />`**](/id/web/components/popover) — Kontainer popover kontekstual mengambang yang terhubung ke elemen target.
- [**`<Tooltip />`**](/id/web/components/tooltip) — Petunjuk tooltip informasi yang muncul saat disorot atau difokuskan.

### Tata Letak Primitif

- [**`<Container />`**](/id/web/components/container) — Kontainer halaman terpusat responsif dengan batas lebar maksimal standar.
- [**`<Box />`**](/id/web/components/box) — Kotak tata letak serbaguna dengan dukungan border modern, padding, dan bayangan elevasi halus.
- [**`<Flex />`**](/id/web/components/flex) — Kontainer tata letak fleksibel dengan konfigurasi arah, align, dan justify.
- [**`<Grid />`**](/id/web/components/grid) — Kontainer CSS Grid dengan pengaturan jumlah kolom dan token jarak.
- [**`<HStack />`**](/id/web/components/h-stack) — Kontainer flex horizontal dengan jarak seragam antar elemen anak.
- [**`<VStack />`**](/id/web/components/v-stack) — Kontainer flex vertikal dengan jarak seragam antar elemen anak.
- [**`<Stack />`**](/id/web/components/stack) — Kontainer tata letak terarah dengan pengaturan jarak fleksibel.
- [**`<Section />`**](/id/web/components/section) — Pembungkus bagian halaman semantik selebar layar dengan token padding vertikal.

---

## Menggunakan Komponen

### Pada Template `.kiw`
Impor komponen berdasarkan nama:

```html
<script>
  import { Button, Card } from '@krewire/ui';
</script>
```

### Pada Kode Go
Impor modul domain komponen:

```go
import "github.com/krewire/ui/web/components"
```

### Kustomisasi Lokal (Opt-in)
Untuk melakukan fork dan mengedit komponen secara lokal di `./components/`:

```bash
krew ui vendor <NamaKomponen>
```

Dan hubungkan stylesheet kanonikal pada tag `<head>` tata letak halaman Anda:

```html
<link rel="stylesheet" href="/styles/krewire-ui.css">
```
