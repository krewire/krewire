---
title: "Panduan Upgrade"
description: "Cara memperbarui CLI krew, modul Go independen, dan hasil build statis dengan bersih."
date: "2026-12-22"
---

# Panduan Upgrade

Panduan memperbarui **`krew`**, **Krewire Libraries** (`pkg.krewire.com/go/*`), dan hasil build **`.krewire/build/`**.

---

## 1. Upgrade CLI `krew`

```bash
# Self-update dari instalasi yang sudah ada
krew self-update

# Atau install langsung via Go
go install github.com/krewire/krew/cli@latest

# Verifikasi versi terpasang
krew version
```

---

## 2. Upgrade Modul Go

Setiap pustaka di `go/` adalah modul Go independen dengan `go.mod` sendiri. Perbarui hanya modul yang benar-benar diimpor aplikasi Anda:

```bash
go get -u pkg.krewire.com/go/app@latest pkg.krewire.com/go/ui@latest pkg.krewire.com/go/data@latest
go mod tidy
```

Verifikasi dengan gerbang kualitas standar Go:

```bash
gofmt -l .
go vet ./...
go test ./...
CGO_ENABLED=0 go build ./...
```

---

## 3. Upgrade Paket TypeScript

Perbarui hanya paket `@krewire/*` yang dipakai frontend Anda (`ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`):

```bash
npm install @krewire/ui@latest
```

---

## 4. Build Bersih & Cache Busting Otomatis

`krew build` menulis output ke **`.krewire/build/`** secara default (bisa diubah lewat `--output`).

Untuk build situs maupun buku (`krew build --target book`), `krew` otomatis menambahkan **hash konten SHA-256 8 karakter** pada tautan `assets/krewire.css` dan `assets/krewire.js`:

```html
<link rel="stylesheet" href="/assets/krewire.css?v=6fbcff1b">
<script src="/assets/krewire.js?v=1b74c487" defer></script>
```

Setiap kali CSS atau JS berubah, cukup rebuild lewat `krew build` dan redeploy — browser dan CDN otomatis mengambil file baru tanpa menaikkan versi manual.

---

## 5. URL Bersih di Belakang Nginx

Untuk hasil ekspor situs/buku statis, atur Nginx agar menyelesaikan rute tanpa ekstensi `.html`:

```nginx
location / {
    try_files $uri $uri.html $uri/index.html $uri/ /index.html =404;
}
```

---

Lanjutkan ke: [**1.5 Lisensi →**](/overview/licensing).
