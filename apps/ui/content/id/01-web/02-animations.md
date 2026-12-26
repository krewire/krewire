---
title: "Animasi & Transisi"
description: "Transisi enter/leave deklaratif, direktif scroll-reveal, kontrol repeat/delay, token gerak, dan CSS keyframe untuk Krewire Web UI."
date: "2026-12-27"
---

# Animasi & Transisi

Krewire Web UI menyediakan transisi enter/leave deklaratif, animasi muncul saat scroll, token gerak, dan keyframe utilitas — dengan dukungan otomatis `prefers-reduced-motion` tanpa pustaka animasi eksternal.

---

## Transisi Enter & Leave

Pasangkan `show` dengan `animate:enter` dan `animate:leave` untuk menganimasikan perubahan visibilitas secara mulus:

```html
<button type="button" class="btn btn-primary btn-sm" @click="open = !open">
  Toggle panel
</button>

<div show="open"
     animate:enter="enter"
     animate:enter.duration="320"
     animate:leave="leave"
     animate:leave.duration="220">
  <div class="alert alert-info">Panel beranimasi</div>
</div>
```

Saat ditampilkan, KrewireTS menerapkan `.enter-from` → `.enter-to`. Saat disembunyikan, `.leave-from` → `.leave-to` dijalankan lalu elemen disembunyikan.

---

## Scroll Reveal, Delay & Repeat

Pasang `animate:onscroll` langsung pada elemen DOM asli (seperti `<div>` atau `<section>` yang membungkus `<Card>`):

```html
<div animate:onscroll="zoom-in"
     animate:onscroll.duration="500"
     animate:delay="180"
     animate:repeat
     animate:repeat.delay="1400">
  <Card>Berulang terus setelah jeda awal</Card>
</div>

<!-- Ulangi sejumlah tertentu -->
<div animate:onscroll="fade-in" animate:delay="200" animate:repeat="3">
  Berjalan 3 kali
</div>
```

Preset bawaan: `fade-in`, `zoom-in`, `slide-left`, `slide-right`.

---

## Token Gerak & Keyframe

| Token | Nilai |
| --- | --- |
| `--duration-fast` | `150ms` |
| `--duration-normal` | `200ms` |
| `--duration-slow` | `300ms` |
| `--ease-standard` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |

Keyframe bawaan: `fade-in`, `fade-out`, `zoom-in`, `zoom-out`, `pop-in`, `pop-out`, `pulse`, dan `spin`.

---

## Referensi Direktif

| Atribut | Default | Deskripsi |
| --- | --- | --- |
| `animate:enter` | `enter` | Kelas dasar saat masuk (berpasangan dengan `-from`/`-to`). |
| `animate:enter.duration` | `260` | Durasi transisi masuk (ms). |
| `animate:enter.delay` | `0` | Jeda sebelum transisi masuk dimulai (ms). |
| `animate:enter.from` / `.to` | `enter-from` / `enter-to` | Nama kelas awal dan akhir kustom untuk transisi masuk. |
| `animate:leave` | `leave` | Kelas dasar saat keluar; menyembunyikan elemen saat selesai. |
| `animate:leave.duration` | `200` | Durasi transisi keluar (ms). |
| `animate:onscroll` | `fade-up` | Preset scroll-reveal (`fade-in`, `zoom-in`, `slide-left`, `slide-right`). |
| `animate:onscroll.duration` | `550` | Durasi transisi scroll-reveal (ms). |
| `animate:onscroll.delay` | `0` | Jeda bertahap saat masuk viewport (ms). |
| `animate:onscroll.threshold` | `0.08` | Rasio irisan viewport (`0`–`1`) untuk memicu animasi. |
| `animate:onscroll.once` | `true` | Setel `false` agar animasi diputar ulang saat scroll kembali. |
| `animate:delay` | `0` | Jeda bersama (ms) sebelum animasi enter, leave, atau onscroll dimulai. |
| `animate:repeat` | `false` | Ulang terus (`animate:repeat`, `"true"`, `"infinite"`) atau sejumlah tetap (`"3"`). |
| `animate:repeat.delay` | `delay` / `1200` | Jeda (ms) di antara siklus pengulangan. |

---

## API Programatik

```js
await window.krewire.enter('#drawer', { duration: 280 });
await window.krewire.leave('#drawer', { duration: 200 });
```

Untuk playground interaktif langsung, kunjungi [Playground Web UI](/web/#animations).
