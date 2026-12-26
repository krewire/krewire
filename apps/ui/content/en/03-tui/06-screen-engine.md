---
title: "Screen Engine"
description: "Double-buffered alternate-screen terminal canvas with TrueColor cells, drawing primitives, and raw keyboard/mouse events."
date: "2026-12-27"
---

# Screen Engine

Import path: `github.com/krewire/ui/tui/screen`

`screen` provides a zero-dependency full-screen rendering engine backed by an alternate screen buffer, double-buffered cell diffing, and keyboard/mouse input decoding.

---

## Rendered Frame Preview

```text
  ╭─ Service Monitor ──────────────────────────────╮
  │                                                │
  │ Status: Healthy                                │
  │                                                │
  │ ████████████████████████████░░░░░░░░░░░░       │
  │                                                │
  │ [↑/↓] Navigate   [r] Refresh   [q] Quit        │
  ╰────────────────────────────────────────────────╯
```

---

## Lifecycle

```go
s := screen.New(os.Stdin, os.Stdout, 100, 30)
if err := s.Open(); err != nil {
	log.Fatal(err)
}
defer s.Close()
```

For unit tests or offscreen rendering, use `screen.NewBufferScreen(w io.Writer, width, height int)`.

---

## Styles & Drawing Primitives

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

Additional primitives:

- `Set(x, y int, r rune, st Style)` — sets a single cell.
- `FillRect(x, y, w, h int, r rune, st Style)` — fills a rectangular region.
- `Resize(width, height int)` — resizes both buffers cleanly.

---

## Input Events

Call `s.ReadEvent()` to read decoded `screen.Event` values (`Kind`, `Rune`, `X`, `Y`):

- Navigation: `EventUp`, `EventDown`, `EventLeft`, `EventRight`, `EventTab`
- Actions: `EventEnter`, `EventEsc`, `EventCtrlC`, `EventRune`
- Pointer: `EventMouseClick`, `EventScrollUp`, `EventScrollDown`

```go
for {
	ev, err := s.ReadEvent()
	if err != nil || ev.Kind == screen.EventCtrlC || ev.Kind == screen.EventEsc {
		break
	}
	if ev.Kind == screen.EventRune && ev.Rune == 'q' {
		break
	}
}
```
