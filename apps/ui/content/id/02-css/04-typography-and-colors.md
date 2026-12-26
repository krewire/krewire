---
title: "Tipografi & Warna"
description: "Stack font, skala tipografi, tinggi baris, tracking, utilitas warna, modifier opasitas, dan nilai arbitrer di KrewireCSS."
date: "2026-12-27"
---

# Tipografi & Warna

---

## Stack Font

| Token | Stack |
| --- | --- |
| `--ui-font-sans` (`--font-sans`) | `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` |
| `--ui-font-display` (`--font-display`) | `'Outfit', 'Inter', system-ui, sans-serif` |
| `--ui-font-mono` (`--font-mono`) | `'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` |

---

## Skala Tipografi

| Utilitas | Token | Ukuran |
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

`text-6xl` dan `text-7xl` juga didukung untuk heading display berukuran besar.

---

## Bobot, Leading & Tracking

- **Bobot**: `font-normal`, `font-medium`, `font-semibold`, `font-bold`, `font-extrabold`, `font-black`.
- **Tinggi baris**: `leading-none`, `leading-tight`, `leading-snug`, `leading-normal`, `leading-relaxed`, `leading-loose`.
- **Tracking**: `tracking-tighter`, `tracking-tight`, `tracking-normal`, `tracking-wide`, `tracking-wider`, `tracking-widest`.
- **Perataan**: `text-left`, `text-center`, `text-right`, `text-justify`.

---

## Utilitas Warna & Nilai Arbitrer

- Teks: `text-fg`, `text-muted`, `text-primary`, `text-primary-content`, `text-secondary`, `text-accent`, `text-success`, `text-info`, `text-warning`, `text-error`.
- Latar: `bg-bg`, `bg-bg-2`, `bg-bg-3`, `bg-subtle`, `bg-primary`, `bg-secondary`, `bg-accent`, `bg-success`, `bg-info`, `bg-warning`, `bg-error`.
- Border: `border-border`, `border-subtle`, `border-primary`, `border-secondary`, `border-accent`, `border-error`, `border-glass`, `border-transparent`.

Nilai arbitrer JIT dan modifier opasitas diresolusi otomatis oleh `ResolveJITUtility`.
