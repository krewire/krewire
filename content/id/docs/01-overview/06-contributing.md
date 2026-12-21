---
title: "Berkontribusi"
description: "Alur kerja kontributor praktis, batas modul, konvensi commit, dan gerbang kualitas di seluruh repositori Krewire."
date: "2026-12-22"
---

# Berkontribusi

Kontribusi ke **Krewire** (`https://github.com/krewire`) mengikuti batas modul yang bersih, Conventional Commits, dan satu set gerbang kualitas Go yang sama.

---

## 1. Aturan Bahasa & Dokumentasi

- **Artefak dalam bahasa Inggris:** Kode, komentar, pesan commit, dan spesifikasi ditulis dalam bahasa Inggris.
- **Dokumentasi dwibahasa (`krewire/content/`):** Jaga bab Inggris (`content/en/docs/`) dan Indonesia (`content/id/docs/`) selaras secara struktur dan fakta.
- **Sumber docs di `krewire`:** `docs.krewire.com` dibangun dari `krewire/content/` lewat `krew build --target book` ke `.krewire/build/`.

---

## 2. Aturan Arsitektur

1. **Satu manifest per modul:** Pertahankan struktur `<lang>/<module>/<submodule>/` dengan satu `go.mod` atau `package.json` per modul. Repositori multi-modul memakai `go.work` tanpa `go.mod` di root.
2. **Dependensi satu arah ke bawah:** Pustaka (`go/`, `ts/`) tidak pernah mengimpor `krew/` atau produk (`auth/`, `cloud/`, `dash/`, `course/`, `krewire.com/`).
3. **Tanpa impor lateral antar produk:** Produk berkomunikasi lewat API, OIDC, atau events — bukan impor langsung antar repo produk.
4. **Kepemilikan poliglot:** TypeScript/JS browser berada di `ts/ui/`; Go (`go/ui/`) menangani parsing `.kiw`, SSR, bundling CSS, dan penyematan aset.
5. **Tanpa hardcoding:** Jangan hardcode secret, URL, port, atau duplikasi blok `<style>` / `<script>` inline.
6. **CSS tanpa prefix:** Gunakan nama kelas tanpa prefix dan token kanonik dari `go/ui/styles/src/tokens.css`.

---

## 3. Alur Kerja & Gerbang Kualitas

Gunakan Conventional Commits (`<type>(<scope>): <description>`) dan verifikasi setiap modul Go yang diubah sebelum push:

```bash
gofmt -l .                     # Harus menghasilkan 0 baris
go vet ./...                   # Harus exit 0
go test ./...                  # Semua pengujian harus lolos
CGO_ENABLED=0 go build ./...   # Build pure-Go harus berhasil
```

---

## 4. Kanal Komunitas

- **Repositori:** [github.com/krewire](https://github.com/krewire)
- **Diskusi:** [github.com/krewire/krewire.com/discussions](https://github.com/krewire/krewire.com/discussions)

---

Lanjutkan ke: [**1.7 Sponsorship →**](/overview/sponsorship).
