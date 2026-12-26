---
title: "Tokens & Utilities Overview"
description: "Reference for KrewireCSS Emerald-Carbon semantic tokens, typography scale, 4px/8px spacing grid, proportional radius, and elevation utilities."
date: "2026-12-27"
---

# Tokens & Utilities Overview

Import path: `github.com/krewire/ui/css`

KrewireCSS defines single-source CSS custom properties and utility classes compiled automatically by `krew build`, with consistent light and dark theme polarity.

---

## Semantic Color Tokens

| Token | Light | Dark | Content (Light / Dark) |
| --- | --- | --- | --- |
| `--primary` | `#39D353` | `#39D353` | `#06130B` / `#06130B` |
| `--secondary` | `#FFFFFF` | `#121915` | `#111613` / `#F2F5F3` |
| `--accent` | `#15803D` | `#22C55E` | `#FFFFFF` / `#06130B` |
| `--success` | `#22C55E` | `#39D353` | `#052E16` / `#06130B` |
| `--info` | `#0EA5E9` | `#38BDF8` | `#FFFFFF` / `#082F49` |
| `--warning` | `#F59E0B` | `#FBBF24` | `#1C1917` / `#1C1917` |
| `--error` | `#F43F5E` | `#FB7185` | `#FFFFFF` / `#1F0A10` |

---

## Typography, Spacing & Grid

- **Scale**: `text-xs`, `text-sm`, `text-base` (`0.90625rem`), `text-2xl`, `text-4xl`, `text-5xl`.
- **Monospace**: `font-mono` (`--ui-font-mono`) with `tabular-nums`.
- **Spacing**: 4px/8px scale (`--ui-space-1` through `--ui-space-24`).
- **Grid**: `grid`, `grid-cols-1..4`, responsive prefixes (`sm:`, `md:`, `lg:`, `xl:`), and `gap-*`.

---

## Proportional Border Radius

Buttons compute their corner radius proportionally from padding, font size, and line height:

```css
--btn-radius: clamp(
  6px,
  calc((var(--btn-pad-y) * 2 + var(--btn-font) * var(--btn-lh)) * 0.24),
  12px
);
```

---

## Elevation & Scrollbar Behavior

- Ambient shadows: `shadow-sm`, `shadow-md`, `shadow-lg`, and `backdrop-blur-md`.
- Scrollbars on code blocks (`pre`, `.chapter pre`, `.code`, `.code-window-pre`, `.terminal`, `.cpv-code-pre`) are hidden by default while remaining scrollable.

For live visual swatches, visit [KrewireCSS Reference](/css/).
