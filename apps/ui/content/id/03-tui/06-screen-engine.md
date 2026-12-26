---
title: "Mesin Layar"
description: "Kanvas terminal layar alternatif double-buffered dengan sel TrueColor, primitif gambar, dan event keyboard/mouse."
date: "2026-12-27"
---

# Mesin Layar

Jalur impor: `github.com/krewire/ui/tui/screen`

`screen` menyediakan mesin rendering layar penuh berbasis alternate screen buffer, double-buffered cell diffing, dan decoding event keyboard/mouse.

---

## Pratinjau Frame Render

```text
  ╭─ Service Monitor ──────────────────────────────╮
  │                                                │
  │ Status: Healthy                                │
  │                                                │
  │ ████████████████████████████░░░░░░░░░░░░       │
  │                                                │
  │ [↑/↓] Navigasi   [r] Muat ulang   [q] Keluar   │
  ╰────────────────────────────────────────────────╯
```

---

## Siklus Hidup

```go
s := screen.New(os.Stdin, os.Stdout, 100, 30)
if err := s.Open(); err != nil {
	log.Fatal(err)
}
defer s.Close()
```

Untuk pengujian unit atau rendering di luar layar, gunakan `screen.NewBufferScreen(w io.Writer, width, height int)`.

---

## Gaya & Primitif Gambar

```go
bg := screen.FG(242, 245, 243).WithBG(9, 12, 10)
border := screen.FG(57, 211, 83).WithBG(9, 12, 10).WithBold()

s.Clear(bg)
s.DrawBox(2, 1, 48, 10, "Service Monitor", border, bg)
s.DrawText(4, 3, 44, "Status: Healthy", bg)
s.DrawProgressBar(
	4, 5, 40,
	7, 10,
	term.RGB{R: 57, G: 211, B: 83},
	term.RGB{R: 23, G: 30, B: 26},
	bg,
)
s.Flush()
```

Primitif lain: `Set`, `FillRect`, dan `Resize`.

---

## Event Input

Gunakan `s.ReadEvent()` untuk membaca `screen.Event`:

- Navigasi: `EventUp`, `EventDown`, `EventLeft`, `EventRight`, `EventTab`
- Aksi: `EventEnter`, `EventEsc`, `EventCtrlC`, `EventRune`
- Pointer: `EventMouseClick`, `EventScrollUp`, `EventScrollDown`
