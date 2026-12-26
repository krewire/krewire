---
title: "Tata Letak & Jarak"
description: "Breakpoint responsif, container, Flexbox, Grid, dan skala jarak 4px/8px di KrewireCSS."
date: "2026-12-27"
---

# Tata Letak & Jarak

KrewireCSS menggunakan grid jarak 4px/8px dan prefix breakpoint responsif mobile-first.

---

## Breakpoint Responsif

| Prefix | Media Query |
| --- | --- |
| `sm:` | `@media (min-width: 640px)` |
| `md:` | `@media (min-width: 768px)` |
| `lg:` | `@media (min-width: 1024px)` |
| `xl:` | `@media (min-width: 1280px)` |
| `2xl:` | `@media (min-width: 1536px)` |

---

## Skala Jarak

| Token | Nilai | Contoh Utilitas |
| --- | --- | --- |
| `--ui-space-0` | `0px` | `p-0`, `m-0`, `gap-0` |
| `--ui-space-1` | `0.25rem` (`4px`) | `p-1`, `gap-1` |
| `--ui-space-2` | `0.5rem` (`8px`) | `p-2`, `gap-2` |
| `--ui-space-3` | `0.75rem` (`12px`) | `p-3`, `gap-3` |
| `--ui-space-4` | `1rem` (`16px`) | `p-4`, `gap-4` |
| `--ui-space-6` | `1.5rem` (`24px`) | `p-6`, `gap-6` |
| `--ui-space-8` | `2rem` (`32px`) | `p-8`, `gap-8` |
| `--ui-space-12` | `3rem` (`48px`) | `py-12`, `m-12` |
| `--ui-space-16` | `4rem` (`64px`) | `py-16` |
| `--ui-space-24` | `6rem` (`96px`) | `py-24` |

Token pecahan `--ui-space-1-5` (`6px`), `--ui-space-2-5` (`10px`), dan `--ui-space-3-5` (`14px`) tersedia untuk kontrol ringkas.

---

## Flexbox, Grid & Container

```html
<div class="container">
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
    <div class="flex flex-col gap-3 p-6 rounded-xl border border-border bg-bg-2">
      Kartu 1
    </div>
  </div>
</div>
```

Padding horizontal container diskalakan melalui `--ui-container-px-sm` (`1rem`) hingga `--ui-container-px-2xl` (`3rem`), dengan lebar maksimum `--ui-max-width: 82.5rem`.
