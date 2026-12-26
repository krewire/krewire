---
title: "Model Aplikasi CLI"
description: "Bangun aplikasi CLI multi-perintah dengan grup Command, bantuan bertahap, saran salah ketik, dan konfigurasi Env berawalan prefix."
date: "2026-12-27"
---

# Model Aplikasi CLI

Jalur impor: `github.com/krewire/ui/tui/core`

`core` menggabungkan paket standar `flag` dan `log/slog` dengan `term` menjadi model aplikasi CLI terstruktur dengan format bantuan dan exit code konsisten.

---

## Perintah & Grup

```go
app := tui.NewApp("acme", "1.2.0").
	WithDescription("CLI platform ACME").
	WithHint("start", "acme dev  (jalankan dev server lokal)")

app.Command(
	tui.NewCommand("dev", "Jalankan dev server lokal", registerDevFlags, runDev).
		WithGroup("Workflow").
		WithExample("acme dev --port 8080").
		WithCore(),
)

app.Command(
	tui.NewCommand("internal-check", "Jalankan diagnostik", nil, runCheck).
		WithHidden(true),
)

os.Exit(int(app.Run(os.Args[1:])))
```

Perintah yang ditandai `WithCore()` ditampilkan lengkap pada bantuan standar, sedangkan perintah lainnya diringkas hingga `help --all` dipanggil.

---

## Bentuk Bantuan Konsisten

- `<app> help`, `<app> --help`, `<app> -h` — bantuan umum
- `<app> help --all`, `<app> -a` — referensi lengkap semua perintah
- `<app> help <command>` — bantuan perintah kanonis
- `<app> <command> --help` / `-h` / `help` — alias flag dan subcommand

---

## Saran Salah Ketik & Exit Code

- `tui.Suggest(name, candidates)` mencari kandidat terdekat saat perintah tidak dikenal.
- Exit code standar: `ExitCodeSuccess` (`0`), `ExitCodeFailure` (`1`), `ExitCodeUsage` (`2`).
- `tui.NewEnv(prefix)` membaca variabel environment berawalan `<PREFIX>_`.
