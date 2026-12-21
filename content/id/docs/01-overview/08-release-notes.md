---
title: "Catatan Rilis"
description: "Ringkasan rilis, API baru, perintah CLI, dan perubahan yang memengaruhi kompatibilitas pada Krewire Libraries dan krew."
date: "2026-12-22"
---

# Catatan Rilis

Halaman ini mencatat setiap rilis penting pada Krewire Go Libraries (`pkg.krewire.com/go/*`) dan CLI `krew`.

---

## v0.4.3 (2026-12-22)

### Sorotan

- **Versioning modul Go yang seragam** — seluruh 17 modul kanonik di `go.work` (`ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `testing`, `tui`, `ui`, `web`) menggunakan tag rilis `v0.4.3` (`<modul>/v0.4.3`).
- **Testing Library mandiri (`pkg.krewire.com/go/testing`)** — suite BDD (`Describe`, `It`), assertion fluent (`Expect`), helper pengujian HTTP, golden/snapshot, HTML/browser, analisis coverage, dan `testgate` sekarang tersedia dari satu import path dengan nama package `test`.
- **Subcommand `krew test`** — jalankan tes melalui `krew test run`, `krew test watch`, `krew test coverage` (`cover`), `krew test list`, `krew test update`, dan `krew test gate`, dengan kompatibilitas penuh terhadap seluruh flag yang sudah ada.

### Perubahan yang Memengaruhi Kompatibilitas

- Ganti import `pkg.krewire.com/go/devtools/testing` dan `pkg.krewire.com/go/devtools/krewtest` ke `pkg.krewire.com/go/testing` (`package test`).

---

## v0.4.2 (2026-12-22)

### Sorotan

- **Scaffold `krew new --app` diperbarui** — proyek baru langsung memakai import path terkini (`pkg.krewire.com/go/core/config`, `pkg.krewire.com/go/security/validation`, `pkg.krewire.com/go/web/server`).

---

## v0.4.1 (2026-12-22)

### Sorotan

- **Render komponen Krewire UI di `ViewEngine`** — view `.kiw` yang dirender lewat `pkg.krewire.com/go/app` otomatis mengenali katalog komponen Krewire UI (`<Badge>`, `<Alert>`, `<Input>`, `<Button>`, `<Card>`, dan komponen lainnya).
- **Komposisi middleware langsung** — `web.Middleware` sekarang menjadi alias dari `router.Middleware`, sehingga `r.Use(web.CSRF())` langsung bisa digunakan tanpa konversi tipe.

---

## v0.4.0 (2026-12-22)

### Sorotan

- **Deteksi otomatis folder view** — `app.New(...)` otomatis mengenali direktori `views/`, `web/views/`, atau `resources/views/` jika tersedia.
- **`ViewEngine` & wiring controller** — menambahkan `WithViews`, `WithViewsDir`, `View`, dan `RegisterController(prefix, ctrl)` pada `Application` (`pkg.krewire.com/go/app`).
- **Service provider dua fase** — menambahkan `BootableProvider` (`Register` lalu `Boot`) agar semua binding container terdaftar sebelum logika startup dijalankan.
- **Migrasi database & scaffolding *domain-first***:
  - Koneksi `DATABASE_URL` dan `WithMigrations(fsys)` dijalankan otomatis saat `Boot`.
  - Menambahkan `krew make model -m <Nama>` dan `krew make resource <Nama>` untuk membuat `model.go`, `repository.go`, dan migrasi.
  - Menambahkan `krew migrate {rollback,reset,refresh,fresh}`.
- **Helper controller** — menambahkan `View`, `Render`, `HTML`, dan `Redirect` pada `web.BaseController`.

---

## Pembaruan

Perbarui dependensi Go Anda ke `v0.4.3`:

```bash
go get pkg.krewire.com/go/app@v0.4.3 pkg.krewire.com/go/testing@v0.4.3
go mod tidy
```

Untuk panduan migrasi langkah demi langkah, lihat [Panduan Upgrade](/id/overview/upgrade-guide).
