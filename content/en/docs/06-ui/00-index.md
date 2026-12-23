---
title: "Krewire UI & Design System"
description: "Zero-dependency Code Garden / Modern design system and component architecture for the Krewire ecosystem."
date: "2026-11-09"
---

# Krewire UI

**Krewire UI (`kui`)** is a zero-dependency, Code Garden / Modern design system and component library built natively for the Krewire ecosystem.

Components can be used directly across both authoring surfaces:

- **Go-Native:** Programmatic, type-safe widgets and nodes (`pkg.krewire.com/go/ui/widget`).
- **`.kiw` DSL:** Declarative Single-File Components (`import { Button } from '@krewire/ui'`).
- **Package-based:** Install once via `krew add @krewire/ui` without copying files into local directories, with optional `krew ui vendor` if custom source ownership is needed.

---

## What is in this Chapter?

1. [**Components Directory (`/ui/components`)**](/docs/ui/components) — Complete reference catalog for all 66 Single-File Components, including buttons, cards, modals, navigation bars, forms, data displays, and layout primitives.
2. **Design Tokens & Pop-Brutalism** — High-contrast semantic color palette, 2.5px solid borders, hard offset drop shadows (`4px 4px 0px var(--border)`), and accessible dark mode inversion.
3. **Go-First Architecture & Tailwind CSS Integration** — Go-First compilation (`CGO_ENABLED=0`), native Tailwind CSS utility styling by default without redundant custom classes, and standard library `embed.FS` distribution.
4. [**Component Playground (`/ui/playground`)**](https://krewire.com/ui/playground) — Live light/dark previews of `Button`, `Badge`, `Input`, `Card`, `Modal`, `Tabs`, and `Alert` with variant and size toggles and one-click copy of the `.kiw` source and usage snippet. The same preview is embedded at the top of each of those component pages.
