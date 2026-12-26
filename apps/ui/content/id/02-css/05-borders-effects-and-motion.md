---
title: "Border, Efek & Gerak"
description: "Lebar border, radius sudut proporsional, bayangan elevasi ambient, glassmorphism, keyframe, token gerak, dan scrollbar blok kode."
date: "2026-12-27"
---

# Border, Efek & Gerak

---

## Border & Radius Sudut

- Lebar: `border`, `border-0`, `border-2`, `border-3`, `border-4`, plus arah `border-t`, `border-b`, `border-l`, `border-r`.
- Gaya: `border-solid`, `border-dashed`, `border-dotted`, `border-none`.
- Skala radius: `rounded-none`, `rounded-xs` (`4px`), `rounded-sm` (`6px`), `rounded` (`8px`), `rounded-md` (`10px`), `rounded-lg` (`12px`), `rounded-xl` (`16px`), `rounded-2xl`, `rounded-3xl`, `rounded-full`.

Tombol menghitung radius sudut secara proporsional dari padding, ukuran font, dan line height:

```css
--btn-radius: clamp(
  6px,
  calc((var(--btn-pad-y) * 2 + var(--btn-font) * var(--btn-lh)) * 0.24),
  12px
);
```

---

## Elevasi & Glassmorphism

- Bayangan ambient: `shadow-sm`, `shadow`, `shadow-md`, `shadow-lg`, `shadow-xl`.
- Blur kaca: `backdrop-blur-sm` (`12px`), `backdrop-blur-md` (`18px`), `backdrop-blur-lg` (`28px`).

---

## Keyframe & Token Gerak

| Token | Nilai |
| --- | --- |
| `--duration-fast` | `150ms` |
| `--duration-normal` | `200ms` |
| `--duration-slow` | `300ms` |
| `--ease-standard` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |

Keyframe bawaan: `fade-in`, `fade-out`, `zoom-in`, `zoom-out`, `pop-in`, `pop-out`, `pulse`, dan `spin`. Lihat [1.3 Animasi & Transisi](/id/web/animations) untuk `animate:enter`, `animate:leave`, `animate:onscroll`, `animate:delay`, dan `animate:repeat`.

---

## Scrollbar Blok Kode

Scrollbar pada `pre`, `pre code`, `.chapter pre`, `.code-block-wrapper pre`, `.code`, `.code-window-pre`, `.terminal`, dan `.cpv-code-pre` disembunyikan secara default (`scrollbar-width: none`, `::-webkit-scrollbar { display: none; }`) namun tetap dapat digulir secara horizontal.
