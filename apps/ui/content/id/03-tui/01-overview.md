---
title: "Toolkit Terminal UI"
description: "Toolkit terminal UI Go murni dengan mode output CLI, prompt, helper umpan balik, komponen tampilan, pewarnaan ANSI, dan mesin layar penuh."
date: "2026-12-27"
---

# Toolkit Terminal UI

Jalur impor: `github.com/krewire/ui/tui`

Krewire Terminal UI adalah toolkit Go tanpa CGO (`CGO_ENABLED=0`) untuk membangun aplikasi CLI terstruktur, prompt interaktif, output terminal bergaya, dan antarmuka terminal layar penuh.

---

## Struktur Paket

| Paket | Tanggung Jawab |
| --- | --- |
| `github.com/krewire/ui/tui` | Titik masuk terpadu yang mengekspor ulang mode output, helper JSON, `Suggest`, `Env`, dan primitif `term`. |
| `github.com/krewire/ui/tui/core` | Model `App` / `Command`, bantuan bertahap (progressive disclosure), saran salah ketik, helper `Result`/JSON, dan mode output universal (`--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`). |
| `github.com/krewire/ui/tui/core/prompt` | Pesan umpan balik (`Info`, `Warning`, `Success`, `Error`), banner (`Intro`, `Outro`, `Note`, `Divider`, `StatusBadge`), prompt interaktif (`Text`, `Password`, `Confirm`, `Select`, `MultiSelect`), `Spinner`, `Progress`, dan komponen tampilan (`Badge`, `Cards`, `KeyValues`, `BarChart`, `Panel`, `Table`, `StyledTable`). |
| `github.com/krewire/ui/tui/term` | Pewarnaan ANSI/TrueColor, `Sanitize`, deteksi TTY dan kapabilitas, helper lebar/pembungkusan teks, gradien, sparkline, `BrailleCanvas`, serta rendering gambar Kitty/half-block. |
| `github.com/krewire/ui/tui/screen` | Mesin sel layar alternatif double-buffered dengan decoding event keyboard dan mouse. |

Mode output universal (`--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`) dimiliki oleh `github.com/krewire/ui/tui/core`. Paket runtime seperti `pkg.krewire.com/go/app/term` dan CLI `krew` memakainya langsung dari `ui/tui`.

---

## Pratinjau Terminal

```text
 ╭──────────────────╮
 │ ◈ Deploy Service │
 ╰──────────────────╯
 ◈ Memeriksa environment tujuan...
 ▸ Lanjutkan deployment? (Y/n): y
 ✓ Layanan berhasil di-deploy.
```

---

## Mulai Cepat

```go
package main

import (
	"flag"
	"os"

	tui "github.com/krewire/ui/tui/core"
	"github.com/krewire/ui/tui/core/prompt"
)

func main() {
	app := tui.NewApp("mycli", "1.0.0").
		WithDescription("Kelola environment langsung dari terminal.")

	app.Command(tui.NewCommand(
		"deploy",
		"Deploy layanan saat ini",
		func(fs *flag.FlagSet) {
			tui.RegisterOutputFlags(fs)
		},
		func(fs *flag.FlagSet) tui.ExitCode {
			mode := tui.ResolveOutputMode(fs)
			tui.SetActiveOutputMode(mode)

			p := &prompt.IO{Out: os.Stdout, Plain: mode == tui.ModePlain}
			if mode == tui.ModeJSON {
				_ = tui.WriteJSON(os.Stdout, tui.ResultOK(map[string]string{"status": "deployed"}))
				return tui.ExitCodeSuccess
			}

			p.Intro("Deploy Service")
			p.Info("Memeriksa environment tujuan...")
			ok, err := p.Confirm("Lanjutkan deployment?", true)
			if err != nil || !ok {
				p.Warning("Deployment dibatalkan.")
				return tui.ExitCodeSuccess
			}
			p.Success("Layanan berhasil di-deploy.")
			return tui.ExitCodeSuccess
		},
	).WithCore())

	os.Exit(int(app.Run(os.Args[1:])))
}
```

---

## Panduan

- [Mode Output](/id/tui/output-modes) — `--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`, dan helper hasil JSON.
- [Prompt & Umpan Balik](/id/tui/prompts-and-feedback) — `Info`, `Warning`, `Success`, `Error`, `Confirm`, `Text`, `Password`, `Select`, `MultiSelect`, `Spinner`, dan `Progress`.
- [Komponen Tampilan](/id/tui/display-components) — `Badge`, `Cards`, `KeyValues`, `BarChart`, `Panel`, `Table`, dan `StyledTable`.
- [Terminal & Styling](/id/tui/terminal-and-styling) — Warna, TrueColor RGB, `Sanitize`, pembungkusan lebar, sparkline, dan grafis.
- [Mesin Layar](/id/tui/screen-engine) — Rendering double-buffered layar alternatif dan input keyboard/mouse.
- [Model Aplikasi CLI](/id/tui/cli-app-model) — `App`, `Command`, grup bantuan, saran salah ketik, dan helper environment.
