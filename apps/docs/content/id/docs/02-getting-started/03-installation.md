---
title: "Instalasi"
description: "Panduan instalasi komprehensif untuk alat pengembang CLI krew di Linux, macOS, dan Windows."
date: "2026-12-22"
---

# Instalasi

CLI **`krew`** adalah perkakas terpadu (developer toolchain & CLI driver) untuk seluruh ekosistem Krewire. Satu binary mandiri mendukung scaffolding proyek, pembuatan kode, server pengembangan lokal dengan live-reload, pengujian, migrasi database, dan kompilasi produksi di seluruh delapan jenis workload.

---

## 1. Persyaratan Sistem

Sebelum menginstal `krew`, pastikan lingkungan pengembangan Anda memenuhi persyaratan dasar berikut:

| Persyaratan | Spesifikasi yang Didukung | Catatan |
| :--- | :--- | :--- |
| **Sistem Operasi** | Linux (Ubuntu, Debian, Fedora, Arch, Alpine), macOS (12+), Windows (10/11) | Binary statis bawaan tersedia untuk semua platform. |
| **Arsitektur** | `amd64` (x86_64), `arm64` (Apple Silicon, server ARM64) | Build statis multi-arsitektur terverifikasi tanpa dependensi C native (`CGO_ENABLED=0`). |
| **Go Runtime** | **Go 1.27.3 atau lebih tinggi** | Diperlukan saat membangun dari source code atau menjalankan workload Go. |
| **Version Control** | `git` (2.30+) | Diperlukan untuk bootstrap template dan pengambilan modul. |

Periksa versi Go Anda saat ini:

```bash
go version
```

> [!NOTE]
> Jika Anda belum menginstal Go, unduh dan pasang paket resmi dari [golang.org/dl](https://golang.org/dl).

---

## 2. Metode Instalasi

Pilih metode penginstalan yang paling sesuai dengan platform Anda:

### Metode A: Skrip Penginstal Otomatis (Linux & macOS)

Metode instalasi yang direkomendasikan untuk sistem Linux dan macOS menggunakan skrip penginstalan otomatis:

```bash
curl -fsSL https://krewire.com/scripts/install.sh | sh
```

#### Cara Kerja Penginstal:
1. **Deteksi Platform:** Memeriksa kernel Anda (`Linux`/`Darwin`) dan arsitektur CPU (`x86_64`/`arm64`).
2. **Resolusi Rilis:** Memilih tag rilis stabil terbaru yang menyediakan binary `krew-<os>-<arch>` untuk platform Anda.
3. **Verifikasi Checksum:** Mengunduh manifes resmi `checksums.txt` dan memvalidasi hash SHA256 sebelum instalasi; checksum hilang atau tidak cocok membatalkan instalasi.
4. **Penempatan Atomik:** Menempatkan binary `krew` ke `/usr/local/bin` menggunakan `install -m 755` (atau `~/.local/bin` jika tanpa akses root).
5. **Pembersihan Aman:** Menangkap sinyal keluar untuk memastikan direktori sementara segera dihapus.

Untuk menentukan direktori kustom:

```bash
curl -fsSL https://krewire.com/scripts/install.sh | INSTALL_DIR="$HOME/bin" sh
```

Untuk mengunci versi stabil tertentu:

```bash
curl -fsSL https://krewire.com/scripts/install.sh | KREW_VERSION=v0.2.2 sh
```

---

### Metode B: Skrip PowerShell Otomatis (Windows)

Pada Windows 10/11, buka PowerShell dan jalankan:

```powershell
irm https://krewire.com/install.ps1 | iex
```

*(Atau: `irm https://krewire.com/scripts/install.ps1 | iex`)*

#### Cara Kerja Penginstal PowerShell:
1. Mendeteksi arsitektur Windows `amd64` atau `arm64`.
2. Mengunduh arsip binary pre-built atau mengompilasi via `go install`.
3. Memasang `krew.exe` ke `$env:LOCALAPPDATA\Programs\krew`.
4. Menambahkan direktori instalasi ke variabel lingkungan `PATH` pengguna secara otomatis.

---

### Metode C: Kompilasi dari Source (Lintas Platform)

CLI `krew` dibangun melalui Go workspace bersama pustaka `go`. Clone kedua repositori secara berdampingan, lalu kompilasi `./cli`:

```bash
git clone https://github.com/krewire/go.git
git clone https://github.com/krewire/krew.git
cd krew
CGO_ENABLED=0 go build -o ../bin/krew ./cli
```

Untuk membangun rilis tertentu, checkout tag-nya di kedua repositori sebelum melakukan kompilasi.

#### Mengonfigurasi PATH Anda:

Pastikan direktori binary Go disertakan dalam profil shell:

**Bash / Zsh (`~/.bashrc` atau `~/.zshrc`):**
```bash
export PATH="$PATH:$(go env GOPATH)/bin"
```

**Fish (`~/.config/fish/config.fish`):**
```fish
set -gx PATH $PATH (go env GOPATH)/bin
```

**Windows PowerShell:**
```powershell
$env:Path += ";$((go env GOPATH))\bin"
```

---

## 3. Memverifikasi Instalasi

Setelah instalasi selesai, pastikan bahwa binary dapat diakses dan berfungsi normal:

### 1. Pemeriksaan Versi

```bash
krew version
```

Output contoh:
```text
krew v0.4.3 (linux/amd64)
```

### 2. Menu Bantuan Interaktif

```bash
krew help
```

---

## 4. Langkah Berikutnya

Dengan `krew` terinstal, Anda dapat membuat proyek baru dalam 30 detik:

```bash
# Inisialisasi aplikasi fullstack baru
krew new --app my-app

# Atau inisialisasi situs statis
# krew new --site my-site

# Masuk ke direktori proyek
cd my-app

# Jalankan server pengembangan lokal (hot-reload)
krew dev

# Kompilasi hasil produksi (binary mandiri atau bundle statis)
krew build
```
