---
title: "Display Components"
description: "Structured terminal display components in prompt: Badge, Cards, KeyValues, BarChart, Panel, Table, and StyledTable."
date: "2026-12-27"
---

# Display Components

Import path: `github.com/krewire/ui/tui/core/prompt`

All display components clamp and wrap cleanly to the detected terminal width and degrade to plain text when `Plain: true` or `NO_COLOR` is set.

---

## Rendered Preview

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

 ╭─ Deployment Summary ──╮
 │ Target: production    │
 │ Commit: 56f7946       │
 │ Status: ready         │
 ╰───────────────────────╯

 ╭────────┬──────────┬──────╮
 │ Service│ Status   │ Port │
 ├────────┼──────────┼──────┤
 │ web    │  UP      │ 8090 │
 │ worker │  WARN    │ 8091 │
 ╰────────┴──────────┴──────╯
```

---

## `Badge`

Formats a solid TrueColor pill badge, degrading to `[LABEL]` when colors are unavailable.

```go
badge := p.Badge("HEALTHY", "success")
fmt.Println(badge)
```

Supported variant names:

- `critical`, `error`, `fail`, `failed`, `red`
- `high`, `orange`
- `medium`, `warn`, `warning`, `yellow`
- `low`, `cyan`
- `ok`, `pass`, `passed`, `success`, `green`
- `navy`, `blue`, `primary`
- `info`, `muted`, `dim`, `gray`

---

## `Cards`

Renders a responsive grid of framed KPI cards that automatically wraps into multiple rows on narrow terminals.

```go
p.Cards([]prompt.Card{
	{Label: "Tests", Value: "148 passed", Color: term.ColorBrightGreen},
	{Label: "Warnings", Value: "0", Color: term.ColorBrightCyan},
	{Label: "Duration", Value: "1.2s", Color: term.ColorWhite},
})
```

---

## `KeyValues`

Renders aligned key/value metadata pairs separated by `│`.

```go
p.KeyValues([][2]string{
	{"Service", "krewire-ui"},
	{"Version", "1.0.0"},
	{"Mode", string(tui.ActiveOutputMode())},
})
```

---

## `BarChart`

Renders horizontal distribution bars clamped to terminal width.

```go
p.BarChart([]prompt.BarRow{
	{Label: "Passed", Value: 42, Total: 50, Color: term.ColorBrightGreen},
	{Label: "Skipped", Value: 6, Total: 50, Color: term.ColorYellow},
	{Label: "Failed", Value: 2, Total: 50, Color: term.ColorRed},
}, 24)
```

---

## `Panel`

Renders a titled rounded box with automatic line wrapping.

```go
p.Panel("Deployment Summary", []string{
	"Target: production",
	"Commit: 56f7946",
	"Status: ready",
}, term.ColorCyan)
```

---

## `Table` and `StyledTable`

- `Table(headers []string, rows [][]string)` sanitizes every cell and fits columns to terminal width.
- `StyledTable(headers []string, rows [][]string)` preserves trusted ANSI styling inside cells (such as `p.Badge(...)` output) while still wrapping wide columns cleanly.

```go
p.StyledTable(
	[]string{"Service", "Status", "Port"},
	[][]string{
		{"web", p.Badge("UP", "success"), "8090"},
		{"worker", p.Badge("WARN", "warning"), "8091"},
	},
)
```
