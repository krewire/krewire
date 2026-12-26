---
title: "Mode Output"
description: "Flag output CLI universal (--colored, --plain, --ui, --json, --agent, --compact), aturan prioritas, dan helper JSON deterministik."
date: "2026-12-27"
---

# Mode Output

Jalur impor: `github.com/krewire/ui/tui/core` (juga diekspor ulang dari `github.com/krewire/ui/tui`)

Mode output CLI universal didefinisikan di `github.com/krewire/ui/tui/core` dan dipakai bersama oleh `pkg.krewire.com/go/app/term` serta `krew`.

---

## Mode yang Tersedia

| Flag | Konstanta | Nilai | Perilaku |
| --- | --- | --- | --- |
| `--colored` | `ModeColored` | `"colored"` | Output ANSI/Unicode berwarna standar. |
| `--plain` | `ModePlain` | `"plain"` | Teks polos tanpa escape ANSI maupun garis kotak. |
| `--ui` | `ModeUI` | `"ui"` | Mode antarmuka terminal interaktif layar penuh. |
| `--json` | `ModeJSON` | `"json"` | JSON berindentasi deterministik ke stdout. |
| `--agent` | `ModeAgent` | `"agent"` | Output ringkas deterministik untuk agen otomatis. |
| `--compact` | `ModeCompact` | `"compact"` | Output padat minim noise untuk manusia maupun alat otomatis. |

Saat beberapa flag dipakai bersamaan, `ResolveOutputMode` menggunakan urutan prioritas:

```text
json > compact > agent > ui > plain > colored
```

---

## Mendaftarkan & Menyelesaikan Flag

```go
fs := flag.NewFlagSet("status", flag.ContinueOnError)
tui.RegisterOutputFlags(fs)
_ = fs.Parse(args)

mode := tui.ResolveOutputMode(fs)
tui.SetActiveOutputMode(mode)

current := tui.ActiveOutputMode()
```

`RegisterOutputFlags` melewati flag yang sudah terdaftar pada `fs`, sehingga aman dipanggil bersama flag kustom.

---

## Output JSON Terstruktur

Pisahkan data terstruktur di `os.Stdout` dan diagnostik di `os.Stderr` menggunakan `Result`, `ResultOK`, `ResultErr`, `RenderJSON`, dan `WriteJSON`:

```go
type Result struct {
	OK    bool   `json:"ok"`
	Data  any    `json:"data,omitempty"`
	Error string `json:"error,omitempty"`
}

_ = tui.WriteJSON(os.Stdout, tui.ResultOK(map[string]any{
	"service": "api",
	"healthy": true,
}))

_ = tui.WriteJSON(os.Stdout, tui.ResultErr("connection refused"))
```
