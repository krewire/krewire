---
title: "Prompt & Umpan Balik"
description: "Pesan status terminal (Info, Warning, Success, Error), banner, prompt interaktif (Confirm, Text, Password, Select, MultiSelect), Spinner, dan Progress."
date: "2026-12-27"
---

# Prompt & Umpan Balik

Jalur impor: `github.com/krewire/ui/tui/core/prompt`

Buat instance `prompt.IO` untuk menampilkan umpan balik status, banner, dan prompt interaktif. Setel `Plain: true` saat mode `--plain` atau output diarahkan ke pipe.

```go
p := &prompt.IO{
	In:    os.Stdin,
	Out:   os.Stdout,
	Plain: mode == tui.ModePlain,
}
```

---

## Pratinjau Output Langsung

```text
 ╭─────────────────╮
 │ ◈ Krewire Setup │
 ╰─────────────────╯
 ╭─ Langkah Berikutnya
 │ Pastikan variabel environment sudah dikonfigurasi.
 ╰─
 ── Verifikasi ─────────────────────────────────────────
 ◈ Memuat konfigurasi...
 ▲ Direktori cache kosong; membangun ulang.
 ✓ Build selesai dalam 1.4d.
 ✖ Flag wajib belum diisi: --env
 ▸ database [CONNECTED]
 ▸ Nama proyek (default: my-service): my-app
 ▸ Terapkan migrasi yang tertunda? (Y/n): y
 ◈ Environment tujuan
  ● 1) Development
  ○ 2) Staging
  ○ 3) Production
   Select [1-3]: 1
 ◈ Mengunggah bundle [━━━━━━━━━━━━━━━━────────]  70%
 ◌ Mengompilasi aset...
 ✔ Mengompilasi aset

 ✦ Setup selesai.
```

---

## Helper Status & Umpan Balik

| Method | Signature | Deskripsi |
| --- | --- | --- |
| `Info` | `p.Info(message string)` | Mencetak baris informasi (`◈`). |
| `Warning` | `p.Warning(message string)` | Mencetak baris peringatan (`▲`). |
| `Warn` | `p.Warn(message string)` | Alias ringkas untuk `Warning`. |
| `Success` | `p.Success(message string)` | Mencetak baris sukses (`✓`). |
| `Error` | `p.Error(message string)` | Mencetak baris error (`✖`). |
| `StatusBadge` | `p.StatusBadge(label, status string)` | Mencetak baris ringkas `▸ label [status]`. |

```go
p.Info("Memuat konfigurasi...")
p.Warning("Direktori cache kosong; membangun ulang.")
p.Success("Build selesai dalam 1.4d.")
p.Error("Flag wajib belum diisi: --env")
p.StatusBadge("database", "CONNECTED")
```

---

## Banner & Pemisah Bagian

| Method | Signature | Deskripsi |
| --- | --- | --- |
| `Intro` | `p.Intro(title string)` | Mencetak banner judul berbingkai. |
| `Outro` | `p.Outro(message string)` | Mencetak baris penutup (`✦`). |
| `Note` | `p.Note(message string, title ...string)` | Mencetak blok catatan multi-baris dengan judul opsional. |
| `Divider` | `p.Divider(label string)` | Mencetak garis horizontal mengikuti lebar terminal. |

---

## Prompt Interaktif

### `Text` dan `Password`

```go
name, err := p.Text(prompt.TextOptions{
	Label:       "Nama proyek",
	Placeholder: "my-service",
	Default:     "my-service",
	Required:    true,
	Validate: func(s string) error {
		if len(s) < 3 {
			return fmt.Errorf("minimal 3 karakter")
		}
		return nil
	},
})

token, err := p.Password(prompt.TextOptions{
	Label:    "Token API",
	Required: true,
})
```

### `Confirm`

```go
proceed, err := p.Confirm("Terapkan migrasi yang tertunda?", true)
```

Menerima `y`/`yes`, `n`/`no`, atau Enter untuk memakai nilai default.

### `Select` dan `MultiSelect`

```go
options := []prompt.Option{
	{Value: "dev", Label: "Development"},
	{Value: "staging", Label: "Staging"},
	{Value: "prod", Label: "Production"},
}

env, err := p.Select("Environment tujuan", options, "dev")
selected, err := p.MultiSelect("Modul aktif", options, []string{"dev"})
```

---

## Progress & Spinner

```go
p.Progress("Mengunggah bundle", 7, 10, 24)

err := p.Spinner("Mengompilasi aset", func() error {
	return buildAssets()
})
```
