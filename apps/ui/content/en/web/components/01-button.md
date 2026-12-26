---
title: "Button"
description: "Core interactive button component supporting primary, secondary, accent, info, warning, success, error, neutral, muted, outline, ghost, and disabled variants."
date: "2026-11-09"
---

# Button

Category: **Actions & Buttons**

The `<Button />` component is the fundamental interactive element of the Krewire UI design system. It renders either an HTML `<button>` or an accessible `<a>` link styled with Code Garden modern subtle borders, soft elevation shadows, and responsive tactile transitions.

---

## Live Preview

<div data-component-preview="Button" data-slug="button"></div>

The frames above load the real `Button.kiw` from Krewire UI, prebuilt by `krew build` for every variant, in the light and dark themes side by side. Use the toggles to switch variants, then copy the component source or the usage snippet.

---

## Examples & Usage

### Color Variants

```html
<Button variant="primary">Primary Action</Button>
<Button variant="secondary">Secondary Action</Button>
<Button variant="accent">Brand Accent</Button>
<Button variant="info">Info</Button>
<Button variant="warning">Warning</Button>
<Button variant="success">Success</Button>
<Button variant="error">Delete</Button>
<Button variant="neutral">Neutral</Button>
<Button variant="muted">Muted</Button>
<Button variant="outline">Outline Border</Button>
<Button variant="ghost">Ghost Button</Button>
<Button variant="disabled" disabled=true>Disabled</Button>
```

### Sizing Scale

```html
<Button variant="primary" size="xs">Extra Small (xs)</Button>
<Button variant="primary" size="sm">Small (sm)</Button>
<Button variant="primary" size="md">Medium (md - default)</Button>
<Button variant="primary" size="lg">Large (lg)</Button>
<Button variant="primary" size="xl">Extra Large (xl)</Button>
```

### With Icons and Links

```html
<!-- Button with prepended icon -->
<Button variant="primary" icon="🚀">Launch Cluster</Button>

<!-- Button rendered as link -->
<Button href="/docs" variant="outline" iconRight="→">
  Read Documentation
</Button>
```

### Disabled and Click Handlers

```html
<Button variant="primary" disabled=true>Disabled State</Button>
<Button variant="error" onClick="handleDeleteEnvironment()">Delete</Button>
```

---

## Supported Props

- `variant`: Button style variant (`primary`, `secondary`, `accent`, `info`, `warning`, `success`, `error`, `neutral`, `muted`, `outline`, `ghost`, `disabled`, default: `primary`).
- `size`: Sizing token (`xs`, `sm`, `md`, `lg`, `xl`, default: `md`).
- `href`: When provided, renders an accessible `<a>` tag with button styling.
- `target`: Target frame when `href` is present (e.g. `_blank`).
- `icon`: Prepend icon or emoji string.
- `iconRight`: Append icon or emoji string.
- `text` / `label`: Button text (alternative to slot body).
- `type`: Button HTML type attribute (`button`, `submit`, `reset`, default: `button`).
- `disabled`: Disables interaction and reduces opacity.
- `onClick`: JavaScript click event handler string.
- `id`: Optional element ID.
- `ariaLabel`: Accessible screen-reader label.
- `class`: Additional CSS classes appended to root.

---

## Visual Tokens & Styling

- **Border**: `var(--pop-border-thin, 2px solid var(--border))`
- **Drop Shadow**: `var(--pop-shadow-sm, 2px 2px 0px var(--border))`
- **Hover Transition**: `translate(-1.5px, -1.5px)` with `var(--pop-shadow, 4px 4px 0px var(--border))`
- **Active State**: `translate(0px, 0px)` with `1px 1px 0px var(--border)`
