---
title: "Tokens & Themes"
description: "Complete Emerald-Carbon light and dark design tokens, semantic colors, glass surfaces, scrollbar variables, and z-index scale."
date: "2026-12-27"
---

# Tokens & Themes

KrewireCSS defines single-source CSS custom properties for both light (`:root`) and dark (`[data-theme="dark"]`, `html.dark`, `.dark`) modes.

---

## Brand & Semantic Palette

| Token | Light | Dark | Content (Light / Dark) |
| --- | --- | --- | --- |
| `--primary` | `#39D353` | `#39D353` | `#06130B` / `#06130B` |
| `--primary-hover` | `#2FC449` | `#4CE066` | — |
| `--secondary` | `#FFFFFF` | `#121915` | `#111613` / `#F2F5F3` |
| `--secondary-hover` | `#ECFDF0` | `#18261E` | — |
| `--accent` | `#15803D` | `#22C55E` | `#FFFFFF` / `#06130B` |
| `--accent-hover` | `#166534` | `#16A34A` | — |
| `--success` | `#22C55E` | `#39D353` | `#052E16` / `#06130B` |
| `--info` | `#0EA5E9` | `#38BDF8` | `#FFFFFF` / `#082F49` |
| `--warning` | `#F59E0B` | `#FBBF24` | `#1C1917` / `#1C1917` |
| `--error` | `#F43F5E` | `#FB7185` | `#FFFFFF` / `#1F0A10` |

---

## Surface, Text & Border Tokens

| Token | Light | Dark |
| --- | --- | --- |
| `--bg` | `#FFFFFF` | `#090C0A` |
| `--bg-2` | `#F6F8F7` | `#101512` |
| `--bg-3` | `#ECEFEE` | `#171E1A` |
| `--fg` | `#111613` | `#F2F5F3` |
| `--fg-muted` | `#525B56` | `#93A098` |
| `--fg-subtle` | `#78827C` | `#647169` |
| `--border` | `#E2E7E4` | `#202924` |
| `--border-subtle` | `#EDF1EE` | `#161D19` |
| `--border-focus` | `#39D353` | `#39D353` |

---

## Glassmorphism & Layering

- Dark surface glass tokens: `--surface-glass`, `--surface-glass-strong`, `--surface-glass-subtle`, `--border-glass`, `--border-glass-highlight`.
- Blur levels: `--glass-blur-sm` (`12px`), `--glass-blur` (`18px`), `--glass-blur-lg` (`28px`).
- Z-index scale: `--ui-z-sticky` (`1100`), `--ui-z-drawer-backdrop` (`1200`), `--ui-z-drawer` (`1250`), `--ui-z-modal-backdrop` (`1300`), `--ui-z-modal` (`1350`), `--ui-z-popover` (`1400`), `--ui-z-tooltip` (`1500`), `--ui-z-toast` (`1600`).

---

## Switching Themes

Toggle `data-theme="dark"` on `<html>` (or add the `.dark` class). All semantic variables invert automatically without duplicating component CSS.
