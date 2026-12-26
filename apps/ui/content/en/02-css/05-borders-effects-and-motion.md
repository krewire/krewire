---
title: "Borders, Effects & Motion"
description: "Border widths, proportional corner radius, ambient elevation shadows, glassmorphism, keyframes, motion tokens, and hidden code scrollbars."
date: "2026-12-27"
---

# Borders, Effects & Motion

---

## Borders & Corner Radius

- Widths: `border`, `border-0`, `border-2`, `border-3`, `border-4`, plus directional `border-t`, `border-b`, `border-l`, `border-r`.
- Styles: `border-solid`, `border-dashed`, `border-dotted`, `border-none`.
- Radius scale: `rounded-none`, `rounded-xs` (`4px`), `rounded-sm` (`6px`), `rounded` (`8px`), `rounded-md` (`10px`), `rounded-lg` (`12px`), `rounded-xl` (`16px`), `rounded-2xl`, `rounded-3xl`, `rounded-full`.

Buttons compute their radius proportionally from padding, font size, and line height:

```css
--btn-radius: clamp(
  6px,
  calc((var(--btn-pad-y) * 2 + var(--btn-font) * var(--btn-lh)) * 0.24),
  12px
);
```

---

## Elevation & Glassmorphism

- Ambient shadows: `shadow-sm`, `shadow`, `shadow-md`, `shadow-lg`, `shadow-xl`.
- Glass blur: `backdrop-blur-sm` (`12px`), `backdrop-blur-md` (`18px`), `backdrop-blur-lg` (`28px`).

---

## Keyframes & Motion Tokens

| Token | Value |
| --- | --- |
| `--duration-fast` | `150ms` |
| `--duration-normal` | `200ms` |
| `--duration-slow` | `300ms` |
| `--ease-standard` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |

Built-in keyframes: `fade-in`, `fade-out`, `zoom-in`, `zoom-out`, `pop-in`, `pop-out`, `pulse`, and `spin`. See [1.2 Animations & Transitions](/web/animations) for `animate:enter`, `animate:leave`, `animate:onscroll`, `animate:delay`, and `animate:repeat`.

---

## Code Block Scrollbars

Scrollbars on `pre`, `pre code`, `.chapter pre`, `.code-block-wrapper pre`, `.code`, `.code-window-pre`, `.terminal`, and `.cpv-code-pre` are hidden by default (`scrollbar-width: none`, `::-webkit-scrollbar { display: none; }`) while remaining horizontally scrollable.
