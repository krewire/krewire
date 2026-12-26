---
title: "Komponen Tampilan"
description: "Komponen tampilan terminal terstruktur di prompt: Badge, Cards, KeyValues, BarChart, Panel, Table, dan StyledTable."
date: "2026-12-27"
---

# Komponen Tampilan

Jalur impor: `github.com/krewire/ui/tui/core/prompt`

Semua komponen tampilan menyesuaikan lebar terminal secara otomatis dan turun ke teks polos saat `Plain: true` atau `NO_COLOR` aktif.

---

## Pratinjau Hasil Render

```text
 ╭────────────╮ ╭──────────╮ ╭──────────╮
 │ Tests      │ │ Warnings │ │ Duration │
 │ 148 passed │ │ 0        │ │ 1.2s     │
 ╰────────────╯ ╰──────────╯ ╰──────────╯

 Service │ krewire-ui
 Version │ 1.0.0
 Mode    │ colored

 Passed   ████████████████████░░░░   42  (84%)
 Skipped  ███░░░░░░░░░░░░░░░░░░░░░    6  (12%)
 Failed   █░░░░░░░░░░░░░░░░░░░░░░░    2  ( 4%)

 ╭─ Ringkasan Deployment ──╮
 │ Target: production      │
 │ Commit: 56f7946         │
 │ Status: ready           │
 ╰─────────────────────────╯

 ╭────────┬──────────┬──────╮
 │ Service│ Status   │ Port │
 ├────────┼──────────┼──────┤
 │ web    │  UP      │ 8090 │
 │ worker │  WARN    │ 8091 │
 ╰────────┴──────────┴──────╯
```

---

## `Badge`

```go
badge := p.Badge("HEALTHY", "success")
fmt.Println(badge)
```

Varian yang didukung: `critical`/`error`/`fail`/`failed`/`red`, `high`/`orange`, `medium`/`warn`/`warning`/`yellow`, `low`/`cyan`, `ok`/`pass`/`passed`/`success`/`green`, `navy`/`blue`/`primary`, serta `info`/`muted`/`dim`/`gray`.

---

## `Cards`

```go
p.Cards([]prompt.Card{
	{Label: "Tests", Value: "148 passed", Color: term.ColorBrightGreen},
	{Label: "Warnings", Value: "0", Color: term.ColorBrightCyan},
	{Label: "Duration", Value: "1.2s", Color: term.ColorWhite},
})
```

---

## `KeyValues`

```go
p.KeyValues([][2]string{
	{"Service", "krewire-ui"},
	{"Version", "1.0.0"},
	{"Mode", string(tui.ActiveOutputMode())},
})
```

---

## `BarChart`

```go
p.BarChart([]prompt.BarRow{
	{Label: "Passed", Value: 42, Total: 50, Color: term.ColorBrightGreen},
	{Label: "Skipped", Value: 6, Total: 50, Color: term.ColorYellow},
	{Label: "Failed", Value: 2, Total: 50, Color: term.ColorRed},
}, 24)
```

---

## `Panel`

```go
p.Panel("Ringkasan Deployment", []string{
	"Target: production",
	"Commit: 56f7946",
	"Status: ready",
}, term.ColorCyan)
```

---

## `Table` dan `StyledTable`

- `Table(headers, rows)` membersihkan escape ANSI pada setiap sel dan menyesuaikan kolom ke lebar terminal.
- `StyledTable(headers, rows)` mempertahankan styling ANSI tepercaya (seperti output `p.Badge(...)`) sambil tetap membungkus kolom lebar dengan rapi.

```go
p.StyledTable(
	[]string{"Service", "Status", "Port"},
	[][]string{
		{"web", p.Badge("UP", "success"), "8090"},
		{"worker", p.Badge("WARN", "warning"), "8091"},
	},
)
```
