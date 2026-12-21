---
title: "Panduan Pembaruan"
description: "Kebijakan versi, instruksi pembaruan CLI krew, pembaruan multi-modul Go, dan migrasi menuju zero-configuration."
date: "2026-12-02"
---

# Panduan Pembaruan (Upgrade Guide)

Panduan ini merinci kebijakan penomoran versi, prosedur pembaruan CLI maupun modul Go, serta arsitektur zero-configuration di seluruh ekosistem Krewire.

---

## 1. Strategi Versi & Janji Kompatibilitas

Krewire mematuhi standar **Semantic Versioning (SemVer 2.0.0)** secara ketat di seluruh ekosistem:

$$\text{vMAJOR}.\text{MINOR}.\text{PATCH}$$

- **Rilis `PATCH` (`v0.1.0` → `v0.1.1`):** Perbaikan bug, optimasi performa, dan pembaruan dokumentasi. Ditujukan agar sepenuhnya kompatibel ke belakang tanpa perubahan yang merusak; ini kebijakan rilis yang belum ditegakkan oleh pemeriksaan kompatibilitas otomatis.
- **Rilis `MINOR` (`v0.1.0` → `v0.2.0`):** Kapabilitas workload baru, paket tambahan, dan flag CLI baru:
  > *"Kapabilitas baru diperkenalkan sebagai paket tambahan; perubahan yang merusak tidak diizinkan pada rilis minor maupun patch."*
- **Rilis `MAJOR` (`v1.0.0`):** Evolusi arsitektur berskala besar. Setiap perubahan yang tidak kompatibel ke belakang didahului oleh peringatan depresiasi dan pembantu migrasi otomatis.

---

## 2. Memperbarui CLI `krew`

Untuk memperbarui instalasi lokal `krew` Anda ke versi rilis terbaru:

### Opsi A: Pembaruan Mandiri (`self-update`)

Jika `krew` sudah terpasang:

```bash
krew self-update
```

### Opsi B: Skrip Shell Otomatis (Linux & macOS)

Jalankan kembali skrip installer resmi:

```bash
curl -fsSL https://krewire.com/scripts/install.sh | sh
```

Skrip ini akan secara otomatis mendeteksi arsitektur CPU Anda, mengunduh rilis binary terbaru, dan memasangnya ke `/usr/local/bin/krew` (atau `~/.local/bin/krew`).

### Opsi C: Menggunakan `go install`

```bash
go install github.com/krewire/krew/cli@latest
```

### Verifikasi Versi Terbaru

```bash
krew version
```

---

## 3. Memperbarui Dependensi Go

Krewire mematuhi aturan **Pure Multi-Module Monorepo**: repositori **tidak** memiliki `go.mod` di root. Sebagai gantinya, setiap pustaka domain (`web`, `orm`, `ui/components`, `hub/sqlite`, dll.) merupakan modul Go independen.

Perbarui hanya modul spesifik yang diimpor oleh aplikasi Anda:

```bash
# Contoh: perbarui modul Krewire yang dipakai proyek Anda
go get -u github.com/krewire/krewire/web@latest github.com/krewire/krewire/orm@latest github.com/krewire/ui/components@latest

# Bersihkan dependensi tak terpakai dan sinkronkan go.sum
go mod tidy
```

Jalankan rangkaian verifikasi untuk memastikan kompatibilitas:

```bash
krew verify
# Atau gerbang standar Go
gofmt -l .
go vet ./...
CGO_ENABLED=0 go test ./...
```

---

## 4. Migrasi ke Zero-Configuration (konvensi *zero-configuration* Opsional)

Krewire beroperasi secara **zero-configuration secara default**. Berkas konvensi *zero-configuration* **tidak lagi diwajibkan** untuk proyek standar dan dapat dihapus dengan aman jika Anda hanya menggunakan nilai bawaan.

### Apa yang Disimpulkan Otomatis oleh `krew`

Saat konvensi *zero-configuration* tidak ada, `krew` menyimpulkan konfigurasi langsung dari tata letak repositori Anda:

- **Nama & Judul Proyek:** Disimpulkan dari nama dasar modul `go.mod` atau nama direktori workspace.
- **Direktori Output & Base URL:** Default ke `.krewire/build` dan `/` (dapat di-override kapan saja dengan `--output` atau `--base`).
- **Bentuk Workload:** Terdeteksi otomatis dari `pages/` (`site`), `content/` (`book`), atau `go.mod` + entrypoint Go (`app`, `cli`, dll.).
- **Mounting Hybrid Site + Docs:** Jika `pages/` dan `content/` sama-sama ada, `krew` otomatis memasang buku dokumentasi di `/docs` dengan Daftar Isi (`TOC`) aktif sementara `pages/index.kiw` memegang `/`.
- **i18n Multibahasa (`content/<locale>/docs`):** Subdirektori terlokalisasi di bawah `content/` (seperti `content/en/docs` dan `content/id/docs`) ditemukan otomatis, dengan memprioritaskan `en` sebagai lokal default/fallback.
- **Prefiks Styling Ter-scope:** Default ke `kui-` untuk KrewireCSS dan KrewireTS.

### Kapan Tetap Menggunakan konvensi *zero-configuration* Opsional

Anda hanya memerlukan konvensi *zero-configuration* saat ingin menimpa nilai bawaan — misalnya menentukan port dev server khusus, mendefinisikan `build.depends_on`, atau mendeklarasikan rute `gateway` kustom:

```yaml
# Berkas override opsional — hapus seluruhnya untuk default zero-config
dev:
  port: 3000

build:
  output: "dist"
```

### Matriks Pemisahan Tanggung Jawab

| Pengaturan / Data | Lokasi Target | Alasan |
| :--- | :--- | :--- |
| **Identitas & Tipe Proyek** | Disimpulkan otomatis dari `go.mod` / struktur folder (override opsional melalui konvensi direktori atau flag CLI) | Nol boilerplate untuk repositori standar |
| **Output Build & Port Dev** | Default `.krewire/build` dan `8080` (override opsional via flag CLI atau konvensi *zero-configuration*) | Override tetap terisolasi pada devtool |
| **Judul Halaman & SEO** | Frontmatter YAML di `.kiw` (`pages/*.kiw`) atau Markdown | Metadata konten berada bersama konten |
| **Navigasi & Footer** | Layout `.kiw` yang dapat digunakan ulang (`layouts/*.kiw`, `components/*.kiw`) | Struktur presentasi menjadi milik komponen UI |
| **Tema & Palet Warna** | Token KrewireCSS (`ui/styles`) atau CSS ter-scope | Variabel gaya berada di stylesheet |
| **Kunci API & Database** | Variabel environment (`.env` / `${env:SECRET_NAME}`) | Kredensial sensitif tidak boleh di-commit |

---

## 5. Routing Indeks Bagian yang Bersih

Build manuskrip teknis mengekspor baik `<section>.html` maupun `<section>/index.html` (misalnya `.krewire/build/docs/index.html` dan `.krewire/build/docs.html`).

Jika Anda menyajikan situs statis di balik Nginx atau container Docker, konfigurasi direktif `try_files` berikut memungkinkan URL bersih tanpa pengalihan garis miring di akhir:

```nginx
location / {
    try_files $uri $uri.html $uri/index.html $uri/ /index.html =404;
}
```

---

## Langkah Selanjutnya

Setelah memahami strategi pembaruan dan model zero-configuration, lanjutkan ke langkah onboarding praktis:

Lanjutkan ke [**2. Memulai (Getting Started) →**](/getting-started).
