---
title: "Output Modes"
description: "Universal CLI output flags (--colored, --plain, --ui, --json, --agent, --compact), precedence rules, and deterministic JSON output helpers."
date: "2026-12-27"
---

# Output Modes

Import path: `github.com/krewire/ui/tui/core` (also re-exported from `github.com/krewire/ui/tui`)

Universal CLI output modes are defined in `github.com/krewire/ui/tui/core` and reused across `pkg.krewire.com/go/app/term` and `krew`.

---

## Available Modes

| Flag | Constant | Value | Behavior |
| --- | --- | --- | --- |
| `--colored` | `ModeColored` | `"colored"` | Default styled ANSI/Unicode terminal output. |
| `--plain` | `ModePlain` | `"plain"` | Unstyled plain text without ANSI escapes or box borders. |
| `--ui` | `ModeUI` | `"ui"` | Full-screen interactive terminal UI mode. |
| `--json` | `ModeJSON` | `"json"` | Deterministic indented JSON on stdout. |
| `--agent` | `ModeAgent` | `"agent"` | Compact deterministic output tailored for automated agents. |
| `--compact` | `ModeCompact` | `"compact"` | Concise, low-noise output readable by both humans and automated tools. |

When multiple flags are passed together, `ResolveOutputMode` applies this precedence:

```text
json > compact > agent > ui > plain > colored
```

---

## Registering & Resolving Flags

```go
fs := flag.NewFlagSet("status", flag.ContinueOnError)
tui.RegisterOutputFlags(fs)
_ = fs.Parse(args)

mode := tui.ResolveOutputMode(fs)
tui.SetActiveOutputMode(mode)

// Anywhere inside the command handler:
current := tui.ActiveOutputMode()
```

`RegisterOutputFlags` skips flags that are already registered on `fs`, so commands can safely call it alongside custom flags.

---

## Structured JSON Output

Keep structured data on `os.Stdout` and diagnostics on `os.Stderr` using `Result`, `ResultOK`, `ResultErr`, `RenderJSON`, and `WriteJSON`:

```go
type Result struct {
	OK    bool   `json:"ok"`
	Data  any    `json:"data,omitempty"`
	Error string `json:"error,omitempty"`
}

// Success payload
_ = tui.WriteJSON(os.Stdout, tui.ResultOK(map[string]any{
	"service": "api",
	"healthy": true,
}))

// Error payload
_ = tui.WriteJSON(os.Stdout, tui.ResultErr("connection refused"))
```

`RenderJSON` returns deterministic indented JSON bytes suitable for snapshots and machine parsing.
