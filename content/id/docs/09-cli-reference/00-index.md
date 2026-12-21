---
title: "Referensi CLI"
description: "Panduan komprehensif untuk CLI krew: arsitektur, flag global, variabel environment, kode keluar, dan alur kerja pengembang harian."
date: "2026-10-08"
---

# Referensi CLI

CLI **`krew`** adalah pintu masuk tunggal yang menyatukan seluruh ekosistem Krewire. Alat ini menggerakkan kedelapan jenis proyek (`app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, `infra`) di balik satu binary dan konvensi **zero-configuration**.

`krew` dibangun secara langsung menggunakan pustaka `tui` dan `tui/term` milik Krewire sendiri, memastikan nol dependensi eksternal, waktu mulai instan (<2 milidetik), dan disiplin kode keluar POSIX yang konsisten.

---

## Isi Bab Ini

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.1</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/commands">Katalog Perintah <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Dokumentasi terperinci untuk setiap perintah <code>krew</code>: flag, sintaks penggunaan, workload yang didukung, dan perilaku eksekusinya.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.2</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/configuration">Skema Konfigurasi (konvensi zero-configuration) <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Spesifikasi menyeluruh skema <code>konvensi zero-configuration</code>: metadata proyek, target build, port server dev, dan blok konfigurasi khusus workload.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.3</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/scripting">Otomasi Tugas &amp; Skrip <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Mendefinisikan perintah otomasi kustom, hook pra-build, dan tugas harian tanpa memerlukan Make atau pustaka task runner eksternal.
    </p>
  </div>

</div>

---

## Opsi Global & Variabel Lingkungan

Perintah `krew` mengenali flag dan variabel lingkungan berikut:

| Flag / Variabel | Tipe | Bawaan | Deskripsi |
| :--- | :--- | :--- | :--- |
| `--help`, `-h` | Boolean | `false` | Menampilkan cara pakai perintah dan deskripsi flag. |
| `--verbose`, `-v` | Boolean | `false` | Keluaran tes yang lebih rinci; hanya diterima oleh `krew test` (bukan flag global). |
| `--addr` | String | `:8080` | Alamat listen untuk `krew serve` dan `krew dev`. |
| `KIW_ENV` | String | `local` | Lingkungan runtime aktif (`local`, `production`, `testing`). |
| `KIW_DEBUG` | Flag | `false` | Mengaktifkan mode debug (`1`, `true`, atau `yes`). |
| `NO_COLOR` | Flag | `false` | Menonaktifkan urutan warna ANSI sesuai standar `NO_COLOR`. |

---

## Kontrak Kode Keluar POSIX

`krew` mengikuti standar kode keluar yang ketat di semua perintah (`errs`):

| Kode Keluar | Konstanta | Arti |
| :---: | :--- | :--- |
| **`0`** | `ExitCodeSuccess` | Perintah selesai dengan sukses tanpa error. |
| **`1`** | `ExitCodeFailure` | Kegagalan operasional atau eksekusi umum (build gagal, tes gagal, error runtime). |
| **`2`** | `ExitCodeUsage` | Kesalahan sintaks baris perintah (flag tidak valid, argumen wajib hilang, perintah tidak dikenal). |
