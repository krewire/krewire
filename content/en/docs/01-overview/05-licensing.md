---
title: "Licensing"
description: "Verified repository licenses across the Krewire ecosystem, open-core tier classifications in model, and the design rules protecting the free core."
date: "2026-12-02"
---

# Licensing

Krewire is structured around an **open-core** boundary: its foundational libraries, UI Library, TUI Library, Testing Library, agent runtime, and public portals are released under the **MIT License**, while enterprise platform services and future commercial tiers are classified separately.

---

## 1. Repository License Inventory

Based on the `LICENSE` files present in each repository:

| Repository | Layer | `LICENSE` File | Notes |
| :--- | :--- | :--- | :--- |
| `krewire` | Layer 1–2 | MIT License | 35 foundational Go standard-library modules (`Copyright (c) 2026 Krewire Contributors`) |
| `hub` | Layer 2 | MIT License | 9 port & adapter modules (database drivers & frontend compiler bridges) |
| `ui` | Layer 2 | MIT License | 11 UI modules (`.kiw` components, KrewireCSS, KrewireTS) |
| `tui` | Layer 2 | MIT License | 2 terminal UI modules (`core`, `term`) |
| `agent` | Layer 2 | MIT License | Autonomous AI agent engine and SDLC governance runtime |
| `krew` | Layer 3 | MIT License | Unified CLI toolchain (`cli`, `core`, `conformance`, `version`) |
| `krewire.com` | Layer 5 | MIT License | Official website, documentation portal, and `mcp` server |
| `krewire.github.io` | Layer 5 | MIT License | Community launchpad, release distribution hub, contributor portal, and sponsorship information hub |
| `auth` | Layer 4 | Proprietary License | Private enterprise IAM platform (`Copyright (c) 2026 Krewire. All rights reserved.`) |
| `cloud` | Layer 4 | Proprietary License | Private enterprise hybrid PaaS & multi-tenant control plane |
| `dash` | Layer 5 | Proprietary License | Private enterprise virtual development workspace & control plane |
| `internal` | Layer 5 | Proprietary License | Private engineering knowledge & ADR hub |

---

## 2. Open-Core Tier Classification (`model`)

The `model` package defines four ordered tiers — `free` → `pro` → `team` → `enterprise` — which can be inspected or asserted for any project using the `krew` CLI:

```bash
krew tier
krew tier --json
krew tier --check free
```

| Tier | Current Status |
| :--- | :--- |
| **`free`** | Active. Covers the entire public open-source core (`model.TierFree`), MIT-licensed. |
| **`pro`** | Defined as a classification only. No packages, commercial license terms, or pricing are published. |
| **`team`** | Defined as a classification only. No packages, commercial license terms, or pricing are published. |
| **`enterprise`** | Defined as a classification only. No packages, commercial license terms, contract terms, or pricing are published. |

> [!NOTE]
> Pricing, commercial license agreements, and support SLAs for `pro`, `team`, and `enterprise` are **not yet defined**.

---

## 3. Design Rules Protecting the Free Core

Krewire enforces three architectural rules on its open-core boundary:

1. **Zero Runtime Lock-In:** Any project referencing only `free` packages must build, deploy, and run with zero license keys, trial expirations, or cloud call-homes.
2. **Additive Wrapper Boundaries:** Any future commercial module may wrap, harden, or optimize a `free` module, but must never become a prerequisite for a `free` module.
3. **Strict Hierarchy Subsets:** Each tier is a strict superset of the tier below it (`free` ⊂ `pro` ⊂ `team` ⊂ `enterprise`).

For full details, see [Open Core & Licensing](/guides/open-core-and-licensing).

---

## Next Steps

- Proceed to [**1.6 Contributing →**](/overview/contributing)
- Or explore [**1.7 Sponsorship →**](/overview/sponsorship)
