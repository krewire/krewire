---
title: "Lisensi"
description: "Daftar file LICENSE terverifikasi di ekosistem Krewire dan batas open-core."
date: "2026-12-22"
---

# Lisensi

Krewire menggunakan batas **open-core**: pustaka fondasi, UI Library, TUI Library, Testing Library, CLI, runtime agen, platform kursus, dan portal publiknya berlisensi **MIT**, sedangkan platform komersial multi-tenant berlisensi **proprietary**.

---

## 1. Lisensi Repositori Terverifikasi

Diperiksa langsung dari file `LICENSE` di setiap repositori:

| Repositori | File `LICENSE` | Peran |
| :--- | :--- | :--- |
| `go` | MIT License (Open-Core Default) | 16 pustaka Go modular (`pkg.krewire.com/go/*`; override `LICENSE` per modul) |
| `ts` | MIT License (Open-Core Default) | 9 paket TypeScript (`@krewire/*`; override `LICENSE` per modul) |
| `rs` | MIT License (Open-Core Default) | Pustaka Rust (`LICENSE` per modul menimpa untuk modul berbayar) |
| `php` | MIT License (Open-Core Default) | Pustaka PHP (`LICENSE` per modul menimpa untuk modul berbayar) |
| `py` | MIT License (Open-Core Default) | Pustaka Python (`LICENSE` per modul menimpa untuk modul berbayar) |
| `krew` | MIT License | CLI developer tunggal (`krew`) |
| `krewire` | MIT License | Situs dokumentasi (`docs.krewire.com`) |
| `agent` | MIT License | Runtime dan perkakas agen AI |
| `course` | MIT License (Kode Platform) | Portal belajar interaktif (`course.krewire.com`); modul pembelajaran berbayar diatur terpisah |
| `krewire.com` | MIT License | Situs utama (`krewire.com`) |
| `krewire.github.io` | MIT License | Portal komunitas open-source (`open.krewire.com`) |
| `auth` | Proprietary License | Platform identitas & SSO (`auth.krewire.com`) |
| `cloud` | Proprietary License | Control plane Cloud PaaS (`cloud.krewire.com`) |
| `dash` | Proprietary License | Workspace & dashboard developer (`dash.krewire.com`) |

---

## 2. Aturan Pelindung Open Core

1. **Lisensi per modul menimpa root:** Pada repositori pustaka open-core, file `LICENSE` di dalam direktori modul menimpa lisensi MIT di root — sehingga modul komersial/berbayar (`pro`, `team`, `enterprise`) bisa hidup berdampingan tanpa mengubah lisensi core gratis.
2. **Tanpa lock-in runtime untuk modul gratis:** Pustaka berlisensi MIT dibangun dan dijalankan tanpa license key, masa uji coba, atau *call-home*.
3. **Batas komersial aditif:** Platform proprietary (`auth`, `cloud`, `dash`) tidak pernah menjadi dependensi build bagi pustaka open-source.
4. **Cek tier lewat `krew`:** Periksa klasifikasi tier proyek Anda dengan `krew tier` (atau `krew tier --json`).

---

Lanjutkan ke: [**1.6 Berkontribusi →**](/overview/contributing).
