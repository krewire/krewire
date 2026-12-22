---
title: Ekosistem Komunitas & Pembuatan Plugin
description: Cara membangun, memverifikasi, dan mempublikasikan adapter, plugin CLI, paket UI, dan template starter komunitas di ekosistem Krewire.
---

# Ekosistem Komunitas & Pembuatan Plugin

Krewire memisahkan inti berbasis standard library Go murni (`krewire`) dari ekosistem ekstensi komunitas berupa adapter, plugin CLI, paket komponen UI, dan template starter. Siapa pun dapat membangun dan mendistribusikan fitur untuk Krewire tanpa perlu melakukan fork pada toolchain inti.

Krewire secara keseluruhan adalah ekosistem berlisensi campuran, bukan satu proyek open source: setiap repositori dilisensikan oleh berkas `LICENSE` miliknya sendiri. Baca §5 (Batas Lisensi) di bawah sebelum Anda membangun di atas, berkontribusi ke, atau mendistribusikan ulang kode Krewire.

## 1. Jalur Ekstensibilitas

### Plugin CLI Eksternal (`krew-<name>`)

Saat Anda menjalankan `krew <name> [args...]`, CLI `krew` secara otomatis memeriksa `~/.krew/plugins` (`$KREW_PLUGIN_DIR`) dan `PATH` untuk mencari executable bernama `krew-<name>` lalu meneruskan argumen, I/O standar, serta exit code-nya.

Buat, verifikasi, dan pasang kerangka awal plugin dalam hitungan detik:

```bash
krew plugin new hello
krew plugin verify ./krew-hello
krew plugin install ./krew-hello
krew hello
```

Kelola plugin terpasang dengan `krew plugin list` dan `krew plugin remove hello`. Anda juga dapat memasang plugin modul Go jarak jauh secara langsung melalui `krew plugin install github.com/owner/krew-hello@latest`.

### Modul Port & Adapter Hub

Driver database pihak ketiga, backend cache, dan bridge frontend mengimplementasikan interface inti (seperti `orm.DB`, `cache.Driver`, atau `storage.Provider`) serta mengikuti kontrak `pkg.krewire.com/go/core/plugin`. Author komunitas dapat mempublikasikan modul Go di repositori mereka sendiri dan mendaftarkannya ke indeks ekosistem.

### Paket UI `.kiw` & Template Starter

- **Paket UI**: Kemas komponen `.kiw` yang dapat dipakai ulang sebagai modul Go standar dan kelola dengan `krew pkg`.
- **Template Starter**: Publikasikan repositori Git yang kompatibel dengan `krew new <project> --template <git-url>`.

## 2. Registry & Penemuan Ekosistem

Indeks registry komunitas terkurasi dihosting secara statis di `https://krewire.github.io/registry/ecosystem.json`.

Cari paket langsung dari CLI:

```bash
krew plugin search postgres
krew plugin search --json
```

Untuk mendaftarkan paket komunitas ke registry, buka Pull Request ke `krewire/krewire.github.io` dengan menambahkan entri pada `public/registry/ecosystem.json` yang memuat `name`, `kind` (`plugin`, `adapter`, `ui`, atau `template`), `module`, `repo`, `description`, `license`, serta status verifikasi konformans.

## 3. Daftar Periksa Konformans & Keamanan

Paket komunitas yang menargetkan lencana `verified-community` wajib memenuhi:

- **Build Go Murni**: Terkompilasi bersih dengan `CGO_ENABLED=0 go build ./...`.
- **Kebersihan Statis**: Lulus `gofmt -l .`, `go vet ./...`, dan `go test ./...`.
- **Nol Rahasia Tertanam**: Membaca kredensial secara dinamis dari environment variable atau `.env`.
- **Layering Satu Arah**: Tidak pernah mengimpor internal platform layer atas (`auth`, `cloud`, `dash`).

## 4. Tata Kelola Terbuka: RFC & Working Groups

- **RFC Terbuka**: Penambahan atau perubahan kontrak interface inti (Layer 1–3) didiskusikan secara terbuka melalui GitHub Discussions sebelum distabilkan.
- **Working Groups**: Kontributor mengorganisasi diri sesuai domain, termasuk Runtime & Web, Hub & Data Adapters, UI & Sistem Desain `.kiw`, CLI & Agent Tooling, serta Dokumentasi & i18n.
- **Jaminan Open-Core Permanen**: Layer inti (Layer 0 hingga Layer 3) di repositori berlisensi MIT yang tercantum pada §5 — kernel dan modul domain `krewire`, CLI `krew`, template starter, dan sistem desain `ui` — tetap berlisensi MIT selamanya sehingga author komunitas dapat membangun dan merilis ekstensi dengan kepastian jangka panjang. Jaminan ini tidak mencakup repositori proprietary (`auth`, `cloud`, `dash`, `internal`), layanan Krewire yang di-hosting atau komersial, maupun Krewire secara keseluruhan.

## 5. Batas Lisensi

Lisensi diberikan per repositori melalui berkas `LICENSE` di root masing-masing repositori. Jika halaman ini dan berkas `LICENSE` berbeda, berkas `LICENSE` yang berlaku. Visibilitas dan lisensi repositori diverifikasi pada 2026-12-11 terhadap metadata GitHub (12 repositori aktif: 8 publik, 4 privat).

| Repositori | Visibilitas | `LICENSE` Root |
| :--- | :--- | :--- |
| [`krewire`](https://github.com/krewire/krewire/blob/main/LICENSE) | Publik | MIT |
| [`krew`](https://github.com/krewire/krew/blob/main/LICENSE) | Publik | MIT |
| [`agent`](https://github.com/krewire/agent/blob/main/LICENSE) | Publik | MIT |
| [`hub`](https://github.com/krewire/hub/blob/main/LICENSE) | Publik | MIT |
| [`tui`](https://github.com/krewire/tui/blob/main/LICENSE) | Publik | MIT |
| [`ui`](https://github.com/krewire/ui/blob/main/LICENSE) | Publik | MIT |
| [`krewire.com`](https://github.com/krewire/krewire.com/blob/main/LICENSE) | Publik | MIT |
| [`krewire.github.io`](https://github.com/krewire/krewire.github.io/blob/main/LICENSE) | Publik | MIT |
| `auth`, `cloud`, `dash`, `internal` | Privat | Proprietary |

> **Pergeseran inventaris repositori (2026-12-22):** repositori `hub`, `tui`, `ui`, dan `internal` pada tabel di atas sudah tidak ada di organisasi Krewire. Kode `hub`, `tui`, dan `ui` kini berada di [`krewire/go`](https://github.com/krewire/go) (MIT); baris `krewire` dibuat sebelum repositori pustaka berganti nama menjadi `krewire/go`. Verifikasi ulang tabel ini dilacak di [krewire/go#831](https://github.com/krewire/go/issues/831).

- **Fondasi MIT**: Lisensi MIT sebuah repositori hanya berlaku untuk kode di repositori tersebut. Lisensi itu bukan pemberian lisensi untuk repositori lain atau untuk produk dan layanan Krewire secara keseluruhan.
- **Komponen proprietary**: `auth`, `cloud`, dan `dash` adalah platform enterprise privat, dan `internal` adalah hub maintainer privat. Kodenya bersifat proprietary dan tidak tercakup oleh fondasi MIT maupun jaminan open-core.
- **Kontribusi**: Kode yang dikontribusikan ke repositori berlisensi MIT dilisensikan di bawah Lisensi MIT repositori tersebut.
- **Ekstensi Anda**: Plugin, adapter, paket UI, dan template yang Anda publikasikan di repositori Anda sendiri dilisensikan oleh Anda. Cantumkan lisensinya pada field `license` di registry (§2).
- **Partisipasi bukan pemberian lisensi**: Keikutsertaan dalam RFC, working group, registry, atau program `verified-community` tidak memberikan hak apa pun di luar yang tercantum pada berkas `LICENSE` terkait.

Sumber kanonis: ikhtisar [Lisensi](/overview/licensing), panduan [Open Core & Lisensi](/guides/open-core-and-licensing), dan [kebijakan Open-Source Core and Commercial Boundaries (GOV-001)](https://github.com/krewire/krewire/blob/main/docs/foundation/open-source-and-commercial-boundaries.md) di repositori inti. Keputusan lisensi tingkat ekosistem dilacak di [krewire/internal#14](https://github.com/krewire/internal/issues/14) (repositori privat; khusus maintainer).
