---
title: "Kelas Semantik"
description: "Kelas komponen semantik siap pakai di KrewireCSS: tombol, badge, alert, card, form, tabel, navigasi, dan overlay."
date: "2026-12-27"
---

# Kelas Semantik

Stylesheet semantik berada di `github.com/krewire/ui/css/src/semantic/` dan dapat dipakai langsung di HTML biasa maupun komponen `.kiw`.

---

## Tombol (`.btn`)

Varian (12 gaya berbeda):

- Merek & aksen: `.btn-primary`, `.btn-secondary`, `.btn-accent`
- Status: `.btn-info`, `.btn-warning`, `.btn-success`, `.btn-error` (alias `.btn-danger`)
- Netral & minimal: `.btn-neutral`, `.btn-muted`, `.btn-outline`, `.btn-ghost`, `.btn-disabled`

Ukuran:

- `.btn-xs` — `--btn-pad-y: 0.25rem; --btn-pad-x: 0.5rem; --btn-font: 0.75rem;`
- `.btn-sm` — `--btn-pad-y: 0.375rem; --btn-pad-x: 0.75rem; --btn-font: 0.8125rem;`
- `.btn-md` — `--btn-pad-y: 0.5rem; --btn-pad-x: 1rem; --btn-font: 0.875rem;`
- `.btn-lg` — `--btn-pad-y: 0.625rem; --btn-pad-x: 1.25rem; --btn-font: 1rem;`
- `.btn-xl` — `--btn-pad-y: 0.75rem; --btn-pad-x: 1.5rem; --btn-font: 1.125rem;`

```html
<button class="btn btn-primary btn-md">Simpan</button>
<button class="btn btn-outline btn-sm">Batal</button>
<button class="btn btn-error btn-sm">Hapus</button>
```

---

## Grup Kelas Komponen

| File | Kelas Utama |
| --- | --- |
| `alert.css` | `.alert`, `.alert-info`, `.alert-success`, `.alert-warning`, `.alert-error`, `.alert-title`, `.alert-message`, `.alert-close` |
| `badge.css` | `.badge`, `.badge-primary`, `.badge-secondary`, `.badge-accent`, `.badge-muted`, `.badge-dot`, varian warna |
| `card.css` | `.card`, `.card-head`, `.card-body`, `.card-footer` |
| `form.css` | `.form-group`, `.form-label`, `.form-input`, `.form-select`, `.form-textarea`, `.field-input`, `.form-error`, `.field-error` |
| `table.css` | `.table-wrapper`, `.table`, `.modern-table` |
| `navbar.css` / `top-bar.css` | `.topbar`, `.nav-links`, `.nav-link` |
| `app-shell.css` | `.sidebar`, `.sidebar-heading`, `.sidebar-link`, `.sidebar-overlay` |
| `drawer.css` | `.drawer`, `.drawer-backdrop` |
| `brand.css` | `.brand`, `.brand-icon`, `.brand-text`, `.brand-badge` |
| `theme-switch.css` | `.theme-toggle`, `.icon-sun`, `.icon-moon` |
| `code-inline.css` | `.code` |
