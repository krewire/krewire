---
title: "Radio"
description: "Tombol radio pilihan tunggal dengan bulatan bergaya modern."
date: "2026-11-09"
---

# Radio

Kategori: **Formulir & Masukan**

Tombol radio pilihan tunggal dengan bulatan bergaya modern.

---

## Contoh Penggunaan Dasar

Gunakan `<Radio />` langsung di dalam halaman `.kiw` atau template tata letak:

```html
<Radio class="kustom-radio">
  <!-- Konten slot atau properti -->
</Radio>
```

---

## Properti & Atribut

- `checked`: Mengonfigurasi atribut atau perilaku `checked`.
- `disabled`: Mengonfigurasi atribut atau perilaku `disabled`.
- `id`: Mengonfigurasi atribut atau perilaku `id`.
- `label`: Mengonfigurasi atribut atau perilaku `label`.
- `name`: Mengonfigurasi atribut atau perilaku `name`.
- `required`: Mengonfigurasi atribut atau perilaku `required`.
- `value`: Mengonfigurasi atribut atau perilaku `value`.

- `class`: Kelas CSS kustom tambahan yang ingin ditambahkan pada elemen utama komponen.

---

## Token Visual & Aksesibilitas

- **Stylesheet Design System**: Mewarisi token CSS terpusat dari `krewire-ui.css` (`--border`, `--radius`, `--pop-shadow`).
- **Mode Gelap (Dark Mode)**: Warna permukaan dan teks otomatis dibalik saat `data-theme="dark"` atau class `.dark` diterapkan pada `:root`.
- **Zero-Bloat**: Dibangun secara native menggunakan elemen primitif HTML standar tanpa ketergantungan npm atau JavaScript berat.
