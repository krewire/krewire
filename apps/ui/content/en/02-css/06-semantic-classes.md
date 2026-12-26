---
title: "Semantic Classes"
description: "Ready-to-use semantic component classes in KrewireCSS: buttons, badges, alerts, cards, forms, tables, navigation, and overlays."
date: "2026-12-27"
---

# Semantic Classes

Semantic stylesheets live under `github.com/krewire/ui/css/src/semantic/` and can be used directly in plain HTML or via `.kiw` components.

---

## Buttons (`.btn`)

Variants (12 distinct styles):

- Brand & emphasis: `.btn-primary`, `.btn-secondary`, `.btn-accent`
- Status: `.btn-info`, `.btn-warning`, `.btn-success`, `.btn-error` (alias `.btn-danger`)
- Neutral & minimal: `.btn-neutral`, `.btn-muted`, `.btn-outline`, `.btn-ghost`, `.btn-disabled`

Sizes:

- `.btn-xs` — `--btn-pad-y: 0.25rem; --btn-pad-x: 0.5rem; --btn-font: 0.75rem;`
- `.btn-sm` — `--btn-pad-y: 0.375rem; --btn-pad-x: 0.75rem; --btn-font: 0.8125rem;`
- `.btn-md` — `--btn-pad-y: 0.5rem; --btn-pad-x: 1rem; --btn-font: 0.875rem;`
- `.btn-lg` — `--btn-pad-y: 0.625rem; --btn-pad-x: 1.25rem; --btn-font: 1rem;`
- `.btn-xl` — `--btn-pad-y: 0.75rem; --btn-pad-x: 1.5rem; --btn-font: 1.125rem;`

```html
<button class="btn btn-primary btn-md">Save</button>
<button class="btn btn-outline btn-sm">Cancel</button>
<button class="btn btn-error btn-sm">Delete</button>
```

---

## Component Class Groups

| File | Primary Classes |
| --- | --- |
| `alert.css` | `.alert`, `.alert-info`, `.alert-success`, `.alert-warning`, `.alert-error`, `.alert-title`, `.alert-message`, `.alert-close` |
| `badge.css` | `.badge`, `.badge-primary`, `.badge-secondary`, `.badge-accent`, `.badge-muted`, `.badge-dot`, color variants |
| `card.css` | `.card`, `.card-head`, `.card-body`, `.card-footer` |
| `form.css` | `.form-group`, `.form-label`, `.form-input`, `.form-select`, `.form-textarea`, `.field-input`, `.form-error`, `.field-error` |
| `table.css` | `.table-wrapper`, `.table`, `.modern-table` |
| `navbar.css` / `top-bar.css` | `.topbar`, `.nav-links`, `.nav-link` |
| `app-shell.css` | `.sidebar`, `.sidebar-heading`, `.sidebar-link`, `.sidebar-overlay` |
| `drawer.css` | `.drawer`, `.drawer-backdrop` |
| `brand.css` | `.brand`, `.brand-icon`, `.brand-text`, `.brand-badge` |
| `theme-switch.css` | `.theme-toggle`, `.icon-sun`, `.icon-moon` |
| `code-inline.css` | `.code` |
