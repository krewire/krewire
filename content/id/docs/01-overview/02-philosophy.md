---
title: "Filosofi"
description: "Filosofi rekayasa, Tiga Pilar (Secure, Sustainable, Scalable), dan aturan praktis yang mengatur codebase Krewire."
date: "2026-12-22"
---

# Filosofi

Krewire dibangun di atas satu tujuan praktis: **membuat proses membangun, memiliki, dan mengoperasikan perangkat lunak menjadi sederhana, hemat, dan andal dalam jangka panjang.**

Setiap repositori dan modul mengikuti tiga pilar — **Secure**, **Sustainable**, dan **Scalable** — yang ditegakkan lewat aturan nyata di kode dan CI.

---

## 1. Tiga Pilar

| Pilar | Arti Praktisnya | Implementasi di Krewire |
| :--- | :--- | :--- |
| **Secure** | Aman secara default sejak commit pertama. | Modul Go berbasis stdlib, dependensi satu arah ke bawah, konfigurasi bertipe & secret berbasis env (tanpa hardcode), guard path traversal, serta modul keamanan/autentikasi eksplisit (`go/security`, `auth.krewire.com`). |
| **Sustainable** | Mudah dibaca dan murah dijalankan bertahun-tahun. | Binary statis `CGO_ENABLED=0`, aset tersemat (`embed`), `go.mod` / `package.json` independen per modul, CSS modular & kode browser `.ts` murni, serta satu gerbang kualitas. |
| **Scalable** | Tambah kemampuan tanpa menulis ulang. | Provider data/cache/storage yang dapat ditukar (`go/data/*`), layanan terpisah berkomunikasi lewat API/OIDC/events, dan nol biaya untuk modul yang tidak dipakai. |

---

## 2. Tujuh Prinsip Praktis

### 1. Miliki Sepenuhnya Output Anda
Aplikasi dikompilasi menjadi binary statis mandiri (`CGO_ENABLED=0`) dengan template dan aset tersemat via `embed` Go. Situs statis dan dokumentasi dibangun bersih ke `.krewire/build/` berupa HTML, CSS, dan JS murni yang dapat di-host di mana saja — tanpa runtime proprietary.

### 2. Biaya adalah Keputusan Desain
Setiap dependensi tambahan menambah waktu build, beban CI, risiko CVE, dan biaya hosting. Krewire memecah fungsionalitas ke **16 modul Go independen** (`pkg.krewire.com/go/*`) dan **9 paket TypeScript** (`@krewire/*`) agar Anda hanya mengompilasi dan men-deploy yang benar-benar diimpor.

### 3. Satu Jalur yang Jelas
Daripada mencampur empat build tool untuk satu produk, Krewire memusatkan alur kerja pada satu CLI developer (**`krew`**) untuk scaffolding, build, bundling, testing, migrasi, MCP, dan deployment. Konvensi menangani kasus umum; flag CLI dan `krewire.yaml` menangani penyesuaian.

### 4. Kode Sederhana, Eksplisit, dan Mudah Diaudit
Utamakan interface eksplisit, error terstruktur, dan standard library Go (`net/http`, `html/template`, `context`, `log/slog`, `testing`) dibanding *reflection magic* atau state global tersembunyi. Rekan baru harus bisa membaca satu paket dari atas ke bawah tanpa menebak perilaku tersembunyi.

### 5. Pustaka Modular, Bukan Lock-In Monolitik
Anda memegang `main.go` dan mengomposisikan hanya pustaka yang dibutuhkan — baik `go/web/docs` untuk dokumentasi, `go/ui` untuk komponen, `go/data/orm` untuk SQL, maupun `go/app` untuk wiring aplikasi fullstack. Pustaka tidak pernah mengimpor `krew` atau aplikasi produk.

### 6. Batas Poliglot yang Bersih
Setiap bahasa berada di tempat terkuatnya tanpa duplikasi:
- **Go** (`go/`): layanan backend, parsing `.kiw`, SSR, bundling CSS, dan build statis.
- **TypeScript** (`ts/ui/`): reaktivitas browser dan behavior DOM, ditranspilasi dan dibundel ke `assets/krewire.js`.
- **Satu sumber kebenaran**: tanpa duplikasi `<style>` atau `<script>` inline di dalam template.

### 7. Terbuka dan Diverifikasi dengan Satu Gerbang
Setiap perubahan Go diverifikasi dengan empat pemeriksaan yang sama sebelum dirilis:

```bash
gofmt -l .
go vet ./...
go test ./...
CGO_ENABLED=0 go build ./...
```

Dokumentasi, pustaka, dan portal dikelola dengan kontrol versi dan Conventional Commits (`<type>(<scope>): <description>`).

---

## 3. Pemetaan Prinsip ke Tiga Pilar

| Prinsip | Secure | Sustainable | Scalable |
| :--- | :---: | :---: | :---: |
| **1. Miliki Sepenuhnya Output Anda** | ✓ | ✓ | |
| **2. Biaya adalah Keputusan Desain** | | ✓ | ✓ |
| **3. Satu Jalur yang Jelas** | ✓ | ✓ | |
| **4. Kode Sederhana, Eksplisit, Mudah Diaudit** | ✓ | ✓ | |
| **5. Pustaka Modular, Bukan Lock-In** | | ✓ | ✓ |
| **6. Batas Poliglot yang Bersih** | | ✓ | ✓ |
| **7. Terbuka & Satu Gerbang Kualitas** | ✓ | ✓ | |

---

Lanjutkan ke: [**1.3 Krewire Workloads →**](/overview/krewire-workloads) atau kembali ke [**1.1 Mengapa Krewire? ←**](/overview/why-krewire).
