---
title: "Terminal & Styling"
description: "ANSI and TrueColor styling, Sanitize, TTY detection, width wrapping, gradients, sparklines, BrailleCanvas, and image rendering in tui/term."
date: "2026-12-27"
---

# Terminal & Styling

Import path: `github.com/krewire/ui/tui/term`

`term` is a zero-dependency standard-library package providing safe ANSI styling, terminal capability detection, wrapping, and visual primitives.

---

## Visual Output Preview

```text
Krewire TUI    ▂▄▃▆█▆▇    READY    [ LIVE ]
```

---

## Terminal Detection & Streams

```go
t := term.NewTerminal()          // stdout
errT := term.NewTerminalFor(os.Stderr)

dataOut := t.DataWriter()        // data stream
diagOut := t.DiagWriter()        // diagnostic stream
cols := t.Width()                // detected column width
isTTY := term.IsTerminal(os.Stdout)
```

`Terminal` respects `NO_COLOR`, `TERM=dumb`, and non-TTY output streams so colors degrade automatically.

---

## Safe Styling & Sanitization

- `term.Sanitize(text)` strips ANSI/VT100 escape sequences and unsafe control characters while keeping `\n`, `\t`, and valid Unicode.
- `t.Paint(text, color, styles)` sanitizes `text` and applies ANSI colors only when `t.ColorSupported` is true.
- `t.RawPaint(text, color, styles)` skips sanitization for trusted pre-formatted strings.
- `t.PaintRGB(text, r, g, b, styles)` and `t.PaintRGBBoth(text, fg, bg, styles)` emit TrueColor sequences.
- Brand helpers: `t.BrandGreen(text, styles...)`, `t.BrandCyan(text, styles...)`, `t.BrandAccent(text, styles...)`.

```go
fmt.Println(t.BrandGreen("READY", term.StyleBold))
fmt.Println(t.PillBadge("LIVE", term.RGB{R: 6, G: 19, B: 11}, term.RGB{R: 57, G: 211, B: 83}))
```

---

## Width, Wrapping & Truncation

| Function | Purpose |
| --- | --- |
| `term.TerminalWidth(f *os.File) int` | Queries the terminal width for `f`. |
| `term.RuneWidth(r rune) int` | Returns the display cell width of a rune. |
| `term.StringWidth(s string) int` | Computes display width ignoring ANSI escapes. |
| `term.Wrap(text string, width int) string` | Wraps text safely to `width` display columns. |
| `term.Truncate(text string, width int, tail string) string` | Truncates text to `width` columns with `tail`. |

---

## Gradients, Sparklines & Graphics

```go
title := t.GradientText("Krewire TUI", term.RGB{R: 57, G: 211, B: 83}, term.RGB{R: 0, G: 209, B: 193}, term.StyleBold)
spark := t.Sparkline([]float64{2, 4, 3, 7, 9, 6, 8}, term.RGB{R: 21, G: 128, B: 61}, term.RGB{R: 57, G: 211, B: 83})

canvas := term.NewBrailleCanvas(20, 6)
canvas.Line(0, 0, canvas.PixelWidth()-1, canvas.PixelHeight()-1)
lines := canvas.Lines()

proto := term.DetectGraphics(t)
halfBlock := term.RenderHalfBlockImage(t, img, 40)
kittySeq, err := term.RenderKittyImage(img, 20, 10)
```
