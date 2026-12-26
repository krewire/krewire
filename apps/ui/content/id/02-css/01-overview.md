---
title: "Ringkasan Token & Utilitas"
description: "Referensi token semantik Emerald-Carbon KrewireCSS, skala tipografi, grid jarak 4px/8px, radius proporsional, dan utilitas elevasi."
date: "2026-12-27"
---

# Ringkasan Token & Utilitas

Jalur impor: `github.com/krewire/ui/css`

KrewireCSS mendefinisikan CSS custom properties dan kelas utilitas tunggal yang dikompilasi otomatis oleh `krew build`, dengan polaritas tema terang dan gelap yang konsisten.

---

## Token Warna Semantik

| Token | Terang | Gelap | Konten (Terang / Gelap) |
| --- | --- | --- | --- |
| `--primary` | `#39D353` | `#39D353` | `#06130B` / `#06130B` |
| `--secondary` | `#FFFFFF` | `#121915` | `#111613` / `#F2F5F3` |
| `--accent` | `#15803D` | `#22C55E` | `#FFFFFF` / `#06130B` |
| `--success` | `#22C55E` | `#39D353` | `#052E16` / `#06130B` |
| `--info` | `#0EA5E9` | `#38BDF8` | `#FFFFFF` / `#082F49` |
| `--warning` | `#F59E0B` | `#FBBF24` | `#1C1917` / `#1C1917` |
| `--error` | `#F43F5E` | `#FB7185` | `#FFFFFF` / `#1F0A10` |

---

## Tipografi, Jarak & Grid

- **Skala**: `text-xs`, `text-sm`, `text-base` (`0.90625rem`), `text-2xl`, `text-4xl`, `text-5xl`.
- **Monospace**: `font-mono` (`--ui-font-mono`) dengan `tabular-nums`.
- **Jarak**: grid 4px/8px (`--ui-space-1` hingga `--ui-space-24`).
- **Grid**: `grid`, `grid-cols-1..4`, prefix responsif (`sm:`, `md:`, `lg:`, `xl:`), dan `gap-*`.

---

## Radius Sudut Proporsional

```css
--btn-radius: clamp(
  6px,
  calc((var(--btn-pad-y) * 2 + var(--btn-font) * var(--btn-lh)) * 0.24),
  12px
);
```

---

## Elevasi & Scrollbar

- Bayangan ambient: `shadow-sm`, `shadow-md`, `shadow-lg`, serta `backdrop-blur-md`.
- Scrollbar pada blok kode (`pre`, `.chapter pre`, `.code`, `.code-window-pre`, `.terminal`, `.cpv-code-pre`) disembunyikan secara default tetapi tetap dapat digulir.

Untuk pratinjau visual langsung, kunjungi [Referensi KrewireCSS](/css/).
