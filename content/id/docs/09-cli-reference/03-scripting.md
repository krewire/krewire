---
title: "Otomasi Tugas & Skrip"
description: "Deklarasikan tugas alur kerja kustom, pipeline build, dan skrip otomasi langsung di konvensi zero-configuration dengan penerusan argumen serta eksekusi lintas platform."
date: "2026-10-08"
---

# Otomasi Tugas & Skrip

Krewire menyertakan mesin otomasi tugas bawaan langsung di dalam `krew`, menghilangkan kebutuhan akan `Makefile`, `npm run`, atau task runner eksternal lainnya.

Tugas-tugas dideklarasikan di dalam blok `scripts:` melalui konvensi direktori atau flag CLI dan dieksekusi melalui `krew run <tugas>`.

---

## Mendefinisikan Skrip melalui konvensi direktori atau flag CLI

```yaml
scripts:
  # Tugas baris tunggal sederhana
  lint: "golangci-lint run ./..."

  # Pipeline multi-perintah berurutan
  ci:
    - "krew fmt"
    - "krew vet"
    - "krew test"

  # Tugas dengan variabel lingkungan
  seed:
    cmd: "go run ./cmd/seed/main.go"
    env:
      DB_MODE: "test"

  # Runner migrasi basis data
  migrate: "go run ./cmd/migrate/main.go up"
```

---

## Mengeksekusi Skrip

Jalankan skrip bernama apa pun menggunakan `krew run`:

```bash
# Menjalankan skrip lint
krew run lint

# Menjalankan seluruh rantai validasi CI
krew run ci
```

### Penerusan Argumen (Argument Forwarding)

Argumen yang diberikan setelah tanda `--` secara otomatis diteruskan ke perintah target:

```bash
krew run migrate -- --steps 2
```

Perintah di balik layar yang dieksekusi:
```bash
go run ./cmd/migrate/main.go up --steps 2
```

---

## Tugas Ekosistem Bawaan

Jika tidak ada skrip dengan nama yang cocok melalui konvensi direktori atau flag CLI, `krew run` akan mencoba mengeksekusi berkas atau titik masuk (entry point) Go yang sesuai:

```bash
krew run ./cmd/server/main.go
```

Hal ini menjamin alur kerja yang mulus dan bebas hambatan, baik untuk tugas pengembangan Go terprogram maupun tugas ad-hoc.
