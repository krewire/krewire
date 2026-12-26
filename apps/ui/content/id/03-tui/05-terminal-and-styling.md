---
title: "Terminal & Styling"
description: "Pewarnaan ANSI dan TrueColor, Sanitize, deteksi TTY, pembungkusan lebar, gradien, sparkline, BrailleCanvas, dan rendering gambar di tui/term."
date: "2026-12-27"
---

# Terminal & Styling

Jalur impor: `github.com/krewire/ui/tui/term`

`term` adalah paket standar Go tanpa dependensi eksternal untuk pewarnaan ANSI aman, deteksi kapabilitas terminal, pembungkusan teks, dan primitif visual.

---

## Pratinjau Output Visual

```text
Krewire TUI    ▂▄▃▆█▆▇    READY    [ LIVE ]
```

---

## Deteksi Terminal & Stream

```go
t := term.NewTerminal()
errT := term.NewTerminalFor(os.Stderr)

dataOut := t.DataWriter()
diagOut := t.DiagWriter()
cols := t.Width()
isTTY := term.IsTerminal(os.Stdout)
```

`Terminal` menghormati `NO_COLOR`, `TERM=dumb`, dan output non-TTY sehingga warna otomatis nonaktif saat dibutuhkan.

---

## Styling Aman & Sanitasi

- `term.Sanitize(text)` menghapus urutan escape ANSI/VT100 dan karakter kontrol berbahaya sambil mempertahankan `\n`, `\t`, dan Unicode valid.
- `t.Paint(text, color, styles)` menyaring `text` lalu memberi warna ANSI bila `t.ColorSupported` bernilai true.
- `t.RawPaint(text, color, styles)` melewati sanitasi untuk string tepercaya yang sudah diformat.
- `t.PaintRGB` dan `t.PaintRGBBoth` memancarkan warna TrueColor RGB.
- Helper merek: `t.BrandGreen`, `t.BrandCyan`, `t.BrandAccent`.

---

## Lebar, Pembungkusan & Pemotongan

- `term.TerminalWidth(f *os.File) int`
- `term.RuneWidth(r rune) int`
- `term.StringWidth(s string) int`
- `term.Wrap(text string, width int) string`
- `term.Truncate(text string, width int, tail string) string`

---

## Gradien, Sparkline & Grafis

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
