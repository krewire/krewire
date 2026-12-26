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

Tujuh komponen inti memiliki pratinjau interaktif: [`Button`](/id/ui/components/button), [`Badge`](/id/ui/components/badge), [`Input`](/id/ui/components/input), [`Card`](/id/ui/components/card), [`Modal`](/id/ui/components/modal), [`Tabs`](/id/ui/components/tabs), dan [`Alert`](/id/ui/components/alert). Setiap halaman menampilkan komponen asli dalam tema terang dan gelap dengan pilihan varian dan ukuran, dan [playground komponen](https://krewire.com/ui/playground) menampilkan ketujuhnya sekaligus.

---

## Kategori Komponen

### Navigasi & Struktur

- [**`<Navbar />`**](/id/ui/components/navbar) — Header aplikasi utama dengan logo brand, tautan navigasi, dan pemicu drawer.
- [**`<NavMenu />`**](/id/ui/components/nav-menu) — Menu navigasi horizontal dengan menu dropdown interaktif.
- [**`<Sidebar />`**](/id/ui/components/sidebar) — Bilah navigasi samping collapsible untuk dokumentasi dan dasbor aplikasi.
- [**`<SideMenu />`**](/id/ui/components/side-menu) — Daftar navigasi vertikal untuk bilah samping administratif.
- [**`<Breadcrumb />`**](/id/ui/components/breadcrumb) — Navigasi jejak hierarkis yang menunjukkan lokasi halaman saat ini.
- [**`<BreadcrumbItem />`**](/id/ui/components/breadcrumb-item) — Segmen individual di dalam jejak navigasi breadcrumb.
- [**`<Tabs />`**](/id/ui/components/tabs) — Pengalih konten bertab yang aksesibel dengan dukungan status aktif persisten.
- [**`<Pagination />`**](/id/ui/components/pagination) — Bilah navigasi halaman dengan tombol sebelum, sesudah, dan tautan angka.
- [**`<Drawer />`**](/id/ui/components/drawer) — Panel geser mulus (*drawer*) untuk navigasi mobile dan panel samping.
- [**`<Hamburger />`**](/id/ui/components/hamburger) — Tombol menu hamburger 3 baris teranimasi untuk membuka drawer mobile.
- [**`<Brand />`**](/id/ui/components/brand) — Logo brand ekosistem lengkap dengan lambang ikon dan badge versi.
- [**`<Head />`**](/id/ui/components/head) — Penyuntik tag head standar untuk metadata, OpenGraph, dan favicon.
- [**`<Footer />`**](/id/ui/components/footer) — Footer situs multi-kolom komprehensif dengan brand, tautan navigasi, dan hak cipta.

### Aksi & Tombol

- [**`<Button />`**](/id/ui/components/button) — Tombol interaktif inti dengan varian primary, secondary, accent, outline, dan ghost.
- [**`<ButtonGroup />`**](/id/ui/components/button-group) — Kelompok tombol bersambung dengan border terpadu dan status aktif.
- [**`<Dropdown />`**](/id/ui/components/dropdown) — Menu dropdown tanpa dependensi yang dibangun di atas elemen native details dan summary.
- [**`<ActionMenu />`**](/id/ui/components/action-menu) — Menu dropdown aksi kontekstual ringkas untuk baris tabel dan kartu.
- [**`<Link />`**](/id/ui/components/link) — Tautan hiperteks aksesibel dengan transisi garis bawah dan keamanan target.
- [**`<Toggle />`**](/id/ui/components/toggle) — Sakelar toggle biner untuk pengubahan pengaturan secara langsung.
- [**`<ThemeSwitch />`**](/id/ui/components/theme-switch) — Tombol pengalih tema gelap dan terang dengan penyimpanan otomatis di localStorage.
- [**`<LangSwitch />`**](/id/ui/components/lang-switch) — Tombol pengalih bahasa untuk aplikasi multi-bahasa internasional.

### Umpan Balik & Status

- [**`<Alert />`**](/id/ui/components/alert) — Banner pemberitahuan kontekstual dengan status info, success, warning, dan error.
- [**`<Banner />`**](/id/ui/components/banner) — Bilah pengumuman tingkat atas yang mencolok dengan tombol penutup.
- [**`<Toast />`**](/id/ui/components/toast) — Notifikasi mengambang ringan (*toast*) dengan pewaktu tutup otomatis.
- [**`<Badge />`**](/id/ui/components/badge) — Lencana mikro pil dengan varian warna untuk tag, jumlah, dan status indikator.
- [**`<Tag />`**](/id/ui/components/tag) — Label kata kunci yang dapat dihapus atau diklik dengan varian warna.
- [**`<Progress />`**](/id/ui/components/progress) — Indikator bilah progres kemajuan berstatus pasti maupun indeterminat.
- [**`<Spinner />`**](/id/ui/components/spinner) — Pemutar loader SVG teranimasi yang aksesibel untuk operasi yang sedang berjalan.
- [**`<Skeleton />`**](/id/ui/components/skeleton) — Placeholder kilau teranimasi saat memuat konten asinkron.
- [**`<Empty />`**](/id/ui/components/empty) — Placeholder status kosong dengan ikon ilustrasi, pesan, dan tombol aksi.
- [**`<Callout />`**](/id/ui/components/callout) — Kotak catatan berbingkai untuk tips, peringatan, dan catatan dokumentasi.

### Tampilan Data & Konten

- [**`<Card />`**](/id/ui/components/card) — Permukaan kartu terangkat dengan slot header, media, isi, dan footer.
- [**`<Stat />`**](/id/ui/components/stat) — Kartu metrik indikator kinerja utama (KPI) dengan angka dan indikator tren.
- [**`<Table />`**](/id/ui/components/table) — Tabel data responsif dengan gaya bergaris, bingkai, dan sorot baris.
- [**`<Accordion />`**](/id/ui/components/accordion) — Panel konten lipat buka-tutup dengan aksesibilitas keyboard lengkap.
- [**`<Collapse />`**](/id/ui/components/collapse) — Kontainer lipat tunggal untuk menampilkan atau menyembunyikan konten.
- [**`<Timeline />`**](/id/ui/components/timeline) — Garis waktu kronologis vertikal untuk jejak aktivitas dan riwayat peristiwa.
- [**`<CodeWindow />`**](/id/ui/components/code-window) — Jendela pratinjau kode bergaya macOS dengan tombol traffic light dan tombol salin.
- [**`<Terminal />`**](/id/ui/components/terminal) — Pratinjau terminal interaktif baris tunggal dengan tombol salin perintah.
- [**`<Code />`**](/id/ui/components/code) — Cuplikan kode monospace sebaris dengan style kontras tinggi.
- [**`<Avatar />`**](/id/ui/components/avatar) — Avatar profil pengguna yang menampilkan gambar dengan inisial cadangan otomatis.
- [**`<Kbd />`**](/id/ui/components/kbd) — Indikator visual tombol keyboard untuk pintasan dan tombol hotkey.
- [**`<Divider />`**](/id/ui/components/divider) — Garis pemisah horizontal atau vertikal dengan label teks opsional.
- [**`<Heading />`**](/id/ui/components/heading) — Pembungkus tipografi heading semantik dari h1 hingga h6.
- [**`<Text />`**](/id/ui/components/text) — Pembungkus tipografi untuk teks paragraf isi, teks pengantar, dan teks diredam.
- [**`<List />`**](/id/ui/components/list) — Kontainer daftar berurutan dan tak berurutan dengan penataan rapi.
- [**`<Ecosystem />`**](/id/ui/components/ecosystem) — Komponen grid interaktif untuk menampilkan arsitektur 11 repositori Krewire.

### Formulir & Masukan

- [**`<Form />`**](/id/ui/components/form) — Pembungkus formulir aksesibel dengan method spoofing dan status pengiriman.
- [**`<Input />`**](/id/ui/components/input) — Kolom input teks standar dengan label mengambang, status error, dan teks bantuan.
- [**`<SearchInput />`**](/id/ui/components/search-input) — Kolom input pencarian khusus dengan ikon cari dan tombol hapus instan.
- [**`<Select />`**](/id/ui/components/select) — Kolom pilihan dropdown select bergaya native.
- [**`<Textarea />`**](/id/ui/components/textarea) — Kolom input teks multi-baris dengan dukungan penyesuaian ukuran otomatis.
- [**`<Checkbox />`**](/id/ui/components/checkbox) — Kotak centang aksesibel berkontras tinggi dengan border halus modern.
- [**`<Radio />`**](/id/ui/components/radio) — Tombol radio pilihan tunggal dengan bulatan bergaya modern.
- [**`<Slider />`**](/id/ui/components/slider) — Input bilah geser rentang angka dengan gelembung nilai dinamis.

### Lapisan Mengambang & Dialog

- [**`<Modal />`**](/id/ui/components/modal) — Dialog modal aksesibel yang dibangun di atas elemen native dialog HTML dengan efek glassmorph.
- [**`<Popover />`**](/id/ui/components/popover) — Kontainer popover kontekstual mengambang yang terhubung ke elemen target.
- [**`<Tooltip />`**](/id/ui/components/tooltip) — Petunjuk tooltip informasi yang muncul saat disorot atau difokuskan.

### Tata Letak Primitif

- [**`<Container />`**](/id/ui/components/container) — Kontainer halaman terpusat responsif dengan batas lebar maksimal standar.
- [**`<Box />`**](/id/ui/components/box) — Kotak tata letak serbaguna dengan dukungan border modern, padding, dan bayangan elevasi halus.
- [**`<Flex />`**](/id/ui/components/flex) — Kontainer tata letak fleksibel dengan konfigurasi arah, align, dan justify.
- [**`<Grid />`**](/id/ui/components/grid) — Kontainer CSS Grid dengan pengaturan jumlah kolom dan token jarak.
- [**`<HStack />`**](/id/ui/components/h-stack) — Kontainer flex horizontal dengan jarak seragam antar elemen anak.
- [**`<VStack />`**](/id/ui/components/v-stack) — Kontainer flex vertikal dengan jarak seragam antar elemen anak.
- [**`<Stack />`**](/id/ui/components/stack) — Kontainer tata letak terarah dengan pengaturan jarak fleksibel.
- [**`<Section />`**](/id/ui/components/section) — Pembungkus bagian halaman semantik selebar layar dengan token padding vertikal.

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
