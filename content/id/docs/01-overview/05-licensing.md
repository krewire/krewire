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
| `go` | MIT License | 16 pustaka Go modular (`pkg.krewire.com/go/*`) |
| `ts` | MIT License | 9 paket TypeScript (`@krewire/*`) |
| `krew` | MIT License | CLI developer tunggal (`krew`) |
| `agent` | MIT License | Runtime dan perkakas agen AI |
| `course` | MIT License | Portal belajar interaktif (`course.krewire.com`) |
| `krewire.com` | MIT License | Situs utama (`krewire.com`) |
| `krewire.github.io` | MIT License | Portal komunitas open-source (`open.krewire.com`) |
| `auth` | Proprietary License | Platform identitas & SSO (`auth.krewire.com`) |
| `cloud` | Proprietary License | Control plane Cloud PaaS (`cloud.krewire.com`) |
| `dash` | Proprietary License | Workspace & dashboard developer (`dash.krewire.com`) |

---

## 2. Aturan Pelindung Open Core

1. **Tanpa lock-in runtime:** Pustaka berlisensi MIT dibangun dan dijalankan tanpa license key, masa uji coba, atau *call-home*.
2. **Batas komersial aditif:** Platform proprietary (`auth`, `cloud`, `dash`) tidak pernah menjadi dependensi build bagi pustaka open-source.
3. **Cek tier lewat `krew`:** Periksa klasifikasi tier proyek Anda dengan `krew tier` (atau `krew tier --json`).

---

Lanjutkan ke: [**1.6 Berkontribusi →**](/overview/contributing).
