---
title: "CLI App Model"
description: "Build structured multi-command CLI apps with Command groups, progressive-disclosure help, typo suggestions, and prefix-scoped Env config."
date: "2026-12-27"
---

# CLI App Model

Import path: `github.com/krewire/ui/tui/core`

`core` composes Go's standard `flag` and `log/slog` packages with `term` into a cohesive CLI application model with consistent help formatting and exit codes.

---

## Commands & Groups

```go
app := tui.NewApp("acme", "1.2.0").
	WithDescription("ACME platform CLI").
	WithHint("start", "acme dev  (run local dev server)")

app.Command(
	tui.NewCommand("dev", "Start local dev server", registerDevFlags, runDev).
		WithGroup("Workflow").
		WithExample("acme dev --port 8080").
		WithCore(),
)

app.Command(
	tui.NewCommand("internal-check", "Run diagnostics", nil, runCheck).
		WithHidden(true),
)

os.Exit(int(app.Run(os.Args[1:])))
```

Commands marked with `WithCore()` appear in full in default help output, while remaining commands are listed compactly until `help --all` is invoked.

---

## Consistent Help Forms

`App.Run` handles all of the following forms with exit code `0`:

- `<app> help` and `<app> --help` / `-h` — general help
- `<app> help --all` / `-a` — complete command reference
- `<app> help <command>` — canonical command help
- `<app> <command> --help` / `-h` / `help` — flag and alias forms

---

## Typo Suggestions & Exit Codes

When an unknown command is entered, `App` prints a matching hint (from `WithHint`) or computes a closest match via `tui.Suggest(name, candidates)`.

Standard exit codes:

- `tui.ExitCodeSuccess` (`0`)
- `tui.ExitCodeFailure` (`1`)
- `tui.ExitCodeUsage` (`2`)

---

## Environment Configuration

Use `tui.NewEnv(prefix)` to read `<PREFIX>_`-scoped environment variables in a predictable way across CLI commands.
