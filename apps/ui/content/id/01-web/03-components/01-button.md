---
title: "Button"
description: "Tombol interaktif inti dengan varian primary, secondary, accent, info, warning, success, error, neutral, muted, outline, ghost, dan disabled."
date: "2026-11-09"
---

# Button

Kategori: **Aksi & Tombol**

Komponen `<Button />` adalah elemen interaktif fundamental dari design system Krewire UI. Komponen ini me-render elemen HTML `<button>` atau tautan `<a>` dengan styling Code Garden modern (border halus, bayangan elevasi bertingkat, dan transisi klik taktil yang responsif).

---

## Pratinjau Langsung

<div data-component-preview="Button" data-slug="button"></div>

Bingkai di atas memuat `Button.kiw` asli dari Krewire UI, yang sudah di-render oleh `krew build` untuk setiap varian, dalam tema terang dan gelap secara berdampingan. Gunakan tombol pilihan untuk mengganti varian, lalu salin kode sumber komponen atau contoh penggunaannya. **Buka di playground** menampilkannya bersama komponen inti lainnya.

---

## Contoh Penggunaan

### Varian Warna

```html
<Button variant="primary">Aksi Utama</Button>
<Button variant="secondary">Aksi Sekunder</Button>
<Button variant="accent">Aksen Merek</Button>
<Button variant="info">Info</Button>
<Button variant="warning">Peringatan</Button>
<Button variant="success">Berhasil</Button>
<Button variant="error">Hapus</Button>
<Button variant="neutral">Netral</Button>
<Button variant="muted">Redup (Muted)</Button>
<Button variant="outline">Garis Tepi (Outline)</Button>
<Button variant="ghost">Tombol Polos (Ghost)</Button>
<Button variant="disabled" disabled=true>Nonaktif</Button>
```

### Skala Ukuran

```html
<Button variant="primary" size="xs">Ekstra Kecil (xs)</Button>
<Button variant="primary" size="sm">Kecil (sm)</Button>
<Button variant="primary" size="md">Sedang (md - standar)</Button>
<Button variant="primary" size="lg">Besar (lg)</Button>
<Button variant="primary" size="xl">Ekstra Besar (xl)</Button>
```

### Dengan Ikon dan Tautan

```html
<!-- Tombol dengan ikon di depan -->
<Button variant="primary" icon="🚀">Luncurkan Kluster</Button>

<!-- Tombol yang berfungsi sebagai tautan tautan -->
<Button href="/docs" variant="outline" iconRight="→">
  Baca Dokumentasi
</Button>
```

### Status Nonaktif dan Handler Klik

```html
<Button variant="primary" disabled=true>Status Nonaktif</Button>
<Button variant="error" onClick="handleDeleteEnvironment()">Hapus</Button>
```

---

## Properti & Atribut

- `variant`: Gaya tampilan tombol (`primary`, `secondary`, `accent`, `info`, `warning`, `success`, `error`, `neutral`, `muted`, `outline`, `ghost`, `disabled`, default: `primary`).
- `size`: Token ukuran tombol (`xs`, `sm`, `md`, `lg`, `xl`, default: `md`).
- `href`: Jika diisi, merender tag `<a>` aksesibel dengan gaya tombol.
- `target`: Target tautan saat `href` digunakan (misal `_blank`).
- `icon`: Ikon atau teks emoji di sebelah kiri teks.
- `iconRight`: Ikon atau teks emoji di sebelah kanan teks.
- `text` / `label`: Teks tombol (alternatif selain isi slot).
- `type`: Nilai atribut type HTML (`button`, `submit`, `reset`, default: `button`).
- `disabled`: Menonaktifkan interaksi dan meredupkan opasitas tombol.
- `onClick`: String fungsi handler event klik JavaScript.
- `id`: ID opsional untuk elemen tombol.
- `ariaLabel`: Label aksesibilitas untuk pembaca layar.
- `class`: Kelas CSS tambahan yang ingin disematkan.

---

## Token Visual & Gaya

- **Border**: `var(--pop-border-thin, 2px solid var(--border))`
- **Bayangan**: `var(--pop-shadow-sm, 2px 2px 0px var(--border))`
- **Transisi Hover**: `translate(-1.5px, -1.5px)` dengan `var(--pop-shadow, 4px 4px 0px var(--border))`
- **Status Aktif**: `translate(0px, 0px)` dengan `1px 1px 0px var(--border)`
