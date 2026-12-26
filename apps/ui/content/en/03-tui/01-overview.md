---
title: "Terminal UI Toolkit"
description: "Pure-Go terminal UI toolkit with CLI output modes, prompts, feedback helpers, display components, ANSI styling, and a full-screen cell engine."
date: "2026-12-27"
---

# Terminal UI Toolkit

Import path: `github.com/krewire/ui/tui`

Krewire Terminal UI is a zero-CGO (`CGO_ENABLED=0`) Go toolkit for building structured CLI applications, interactive prompts, styled terminal output, and full-screen terminal interfaces.

---

## Package Structure

| Package | Responsibility |
| --- | --- |
| `github.com/krewire/ui/tui` | Unified entry point re-exporting core output modes, JSON helpers, `Suggest`, `Env`, and `term` primitives. |
| `github.com/krewire/ui/tui/core` | CLI `App` / `Command` model, progressive-disclosure help, typo suggestions, structured `Result`/JSON helpers, and universal output modes (`--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`). |
| `github.com/krewire/ui/tui/core/prompt` | Feedback lines (`Info`, `Warning`, `Success`, `Error`), banners (`Intro`, `Outro`, `Note`, `Divider`, `StatusBadge`), interactive prompts (`Text`, `Password`, `Confirm`, `Select`, `MultiSelect`), `Spinner`, `Progress`, and display components (`Badge`, `Cards`, `KeyValues`, `BarChart`, `Panel`, `Table`, `StyledTable`). |
| `github.com/krewire/ui/tui/term` | ANSI/TrueColor styling, `Sanitize`, TTY and capability detection, width/wrap helpers, gradients, sparklines, `BrailleCanvas`, and Kitty/half-block image rendering. |
| `github.com/krewire/ui/tui/screen` | Double-buffered alternate-screen cell engine with raw keyboard and mouse event decoding. |

The universal output modes (`--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`) belong to `github.com/krewire/ui/tui/core`. Runtime packages such as `pkg.krewire.com/go/app/term` and the `krew` CLI consume them directly from `ui/tui`.

---

## Terminal Preview

```text
 ╭──────────────────╮
 │ ◈ Deploy Service │
 ╰──────────────────╯
 ◈ Checking target environment...
 ▸ Continue deployment? (Y/n): y
 ✓ Service deployed.
```

---

## Quick Start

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
		WithDescription("Manage environments from the terminal.")

	app.Command(tui.NewCommand(
		"deploy",
		"Deploy the current service",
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
			p.Info("Checking target environment...")
			ok, err := p.Confirm("Continue deployment?", true)
			if err != nil || !ok {
				p.Warning("Deployment cancelled.")
				return tui.ExitCodeSuccess
			}
			p.Success("Service deployed.")
			return tui.ExitCodeSuccess
		},
	).WithCore())

	os.Exit(int(app.Run(os.Args[1:])))
}
```

---

## Guides

- [Output Modes](/tui/output-modes) — `--colored`, `--plain`, `--ui`, `--json`, `--agent`, `--compact`, and JSON result helpers.
- [Prompts & Feedback](/tui/prompts-and-feedback) — `Info`, `Warning`, `Success`, `Error`, `Confirm`, `Text`, `Password`, `Select`, `MultiSelect`, `Spinner`, and `Progress`.
- [Display Components](/tui/display-components) — `Badge`, `Cards`, `KeyValues`, `BarChart`, `Panel`, `Table`, and `StyledTable`.
- [Terminal & Styling](/tui/terminal-and-styling) — Colors, TrueColor RGB, `Sanitize`, width wrapping, sparklines, and graphics.
- [Screen Engine](/tui/screen-engine) — Alternate-screen double-buffered rendering and keyboard/mouse input.
- [CLI App Model](/tui/cli-app-model) — `App`, `Command`, help groups, typo suggestions, and environment helpers.
