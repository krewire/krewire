---
title: "Typography & Colors"
description: "Font families, type scale, line heights, tracking, color utilities, opacity modifiers, and arbitrary values in KrewireCSS."
date: "2026-12-27"
---

# Typography & Colors

---

## Font Stacks

| Token | Stack |
| --- | --- |
| `--ui-font-sans` (`--font-sans`) | `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` |
| `--ui-font-display` (`--font-display`) | `'Outfit', 'Inter', system-ui, sans-serif` |
| `--ui-font-mono` (`--font-mono`) | `'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` |

---

## Type Scale

| Utility | Token | Size |
| --- | --- | --- |
| `text-2xs` | `--ui-text-2xs` | `0.625rem` (`10px`) |
| `text-xs` | `--ui-text-xs` | `0.6875rem` (`11px`) |
| `text-sm` | `--ui-text-sm` | `0.8125rem` (`13px`) |
| `text-base` | `--ui-text-base` | `0.90625rem` (`14.5px`) |
| `text-md` | `--ui-text-md` | `1rem` (`16px`) |
| `text-lg` | `--ui-text-lg` | `1.0625rem` (`17px`) |
| `text-xl` | `--ui-text-xl` | `1.25rem` (`20px`) |
| `text-2xl` | `--ui-text-2xl` | `1.5rem` (`24px`) |
| `text-3xl` | `--ui-text-3xl` | `1.875rem` (`30px`) |
| `text-4xl` | `--ui-text-4xl` | `2.25rem` (`36px`) |
| `text-5xl` | `--ui-text-5xl` | `3rem` (`48px`) |

`text-6xl` and `text-7xl` are also supported for hero display headings.

---

## Weights, Leading & Tracking

- **Weights**: `font-normal` (`400`), `font-medium` (`500`), `font-semibold` (`600`), `font-bold` (`700`), `font-extrabold` (`800`), `font-black` (`900`).
- **Line heights**: `leading-none` (`1`), `leading-tight` (`1.25`), `leading-snug` (`1.375`), `leading-normal` (`1.5`), `leading-relaxed` (`1.625`), `leading-loose` (`2`).
- **Tracking**: `tracking-tighter` (`-0.05em`), `tracking-tight` (`-0.025em`), `tracking-normal`, `tracking-wide`, `tracking-wider`, `tracking-widest`.
- **Alignment**: `text-left`, `text-center`, `text-right`, `text-justify`.

---

## Color Utilities & Arbitrary Values

Semantic utilities bind directly to theme variables:

- Text: `text-fg`, `text-muted`, `text-primary`, `text-primary-content`, `text-secondary`, `text-accent`, `text-success`, `text-info`, `text-warning`, `text-error`.
- Backgrounds: `bg-bg`, `bg-bg-2`, `bg-bg-3`, `bg-subtle`, `bg-primary`, `bg-secondary`, `bg-accent`, `bg-success`, `bg-info`, `bg-warning`, `bg-error`.
- Borders: `border-border`, `border-subtle`, `border-primary`, `border-secondary`, `border-accent`, `border-error`, `border-glass`, `border-transparent`.

JIT arbitrary values and opacity modifiers are resolved automatically by `ResolveJITUtility`.
