---
title: "Panduan Kontribusi"
description: "Alur kerja kontributor, invarian arsitektur, gerbang mutu wajib, dan aturan dokumentasi dwibahasa di ekosistem Krewire."
date: "2026-12-02"
---

# Panduan Kontribusi

Kontribusi ke **Ekosistem Krewire** (`https://github.com/krewire`) diatur oleh invarian arsitektural bersama, alur kerja berbasis trunk, dan gerbang mutu wajib di seluruh repositori.

---

## 1. Standar Bahasa & Dokumentasi

- **Artefak Repositori dalam Bahasa Inggris:** Seluruh kode, komentar, docstring, pesan commit, ADR, kasus uji, dan spesifikasi harus ditulis dalam **Bahasa Inggris**.
- **Paritas Dokumentasi Dwibahasa (`krewire.com`):** Pembaruan dokumentasi di `krewire.com` wajib menjaga paritas 1:1 antara Bahasa Inggris (`content/en/docs/`) dan Bahasa Indonesia (`content/id/docs/`), yang diverifikasi oleh `scripts/py/check-i18n-parity.py`.

---

## 2. Invarian Arsitektural

Setiap pull request wajib menjaga **Arsitektur Piramida 6 Lapis**:

1. **Pure Multi-Module Monorepo:** Jangan menambahkan `go.mod` di root repositori. Setiap modul berada di `<repo>/<modul>/go.mod` dan dikoordinasikan secara lokal melalui `go.work`.
2. **Isolasi Pihak Ketiga (`hub/*`):** Modul fondasi `krewire/*` harus tetap 100% Go Standard Library. Driver database eksternal (`modernc.org/sqlite`, `github.com/jackc/pgx/v5`, `github.com/go-sql-driver/mysql`, `redis`) dan bridge kompiler frontend (`svelte`, `tailwind`, `vue`) masuk secara eksklusif melalui `hub/*`.
3. **Dependensi Satu Arah ke Bawah:** Dependensi hanya boleh mengalir ke bawah (`Layer N → Layer < N`). Lapisan lebih rendah tidak boleh mengimpor lapisan lebih tinggi.
4. **Isolasi Tooling:** Modul domain (`krewire/*`) tidak boleh mengimpor `krew` maupun `agent`.
5. **Nol Kopling Lateral Antar-Peer:** Platform sejajar (`cloud`, `auth`, `krew`, `dash`) tidak boleh saling mengimpor secara langsung; komunikasi dilakukan melalui API gateway, federasi OIDC, atau event asinkron.
6. **Pure-Go (`CGO_ENABLED=0`):** Seluruh kode Go harus terkompilasi bersih dengan `CGO_ENABLED=0`.

---

## 3. Alur Kerja Kontribusi

1. **Mulai dari GitHub Issue:**
   Temukan tugas terbuka di repositori target dan referensikan nomor issue (`ref #<NomorIssue>`):
   ```bash
   gh issue list -R krewire/<nama-repo> --state open
   ```
2. **Branching Berbasis Trunk:**
   Buat branch dari `main` dengan prefiks yang jelas (`feat/<nama>`, `fix/<nama>`, `refactor/<nama>`, `docs/<nama>`), serta jaga commit tetap fokus ($\le 300$ baris kode per commit).
3. **Conventional Commits:**
   Gunakan prefiks standar: `feat(<scope>): ...`, `fix(<scope>): ...`, `docs(<scope>): ...`, `refactor(<scope>): ...`, `test(<scope>): ...`, `chore(<scope>): ...`.
4. **Urutan Commit Bottom-Up Lintas Repositori:**
   Jika perubahan mencakup beberapa repositori, commit dilakukan berurutan dari lapisan bawah ke atas:
   `krewire` → `hub` → `ui` / `tui` → `auth` / `cloud` / `krew` → `dash` / `internal` / `krewire.com`.

---

## 4. Gerbang Mutu Wajib

Sebelum mengajukan pull request, setiap repositori yang disentuh harus lolos keempat gerbang mutu Go berikut:

```bash
gofmt -l .                     # Harus mengembalikan 0 baris
go vet ./...                   # Harus keluar dengan kode 0
go test -v ./...               # Seluruh unit test dan layering test harus lulus
CGO_ENABLED=0 go build ./...   # Kompilasi Pure-Go harus berhasil
```

Saat berkontribusi dokumentasi di `krewire.com`, verifikasi juga paritas dwibahasa:

```bash
python3 scripts/py/check-i18n-parity.py
```

---

## 5. Kanal Komunitas

- **Repositori Sumber:** [github.com/krewire](https://github.com/krewire)
- **Diskusi & Masukan:** [github.com/krewire/krewire.com/discussions](https://github.com/krewire/krewire.com/discussions)

---

## Langkah Selanjutnya

- Lanjutkan ke [**1.7 Sponsorship →**](/overview/sponsorship)
- Atau lanjut ke [**2. Memulai (Getting Started) →**](/getting-started)
