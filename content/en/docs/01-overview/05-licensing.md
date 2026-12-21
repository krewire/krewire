---
title: "Licensing"
description: "Verified repository LICENSE files across the Krewire ecosystem and the open-core boundary."
date: "2026-12-22"
---

# Licensing

Krewire follows an **open-core** boundary: its foundational libraries, UI Library, TUI Library, Testing Library, CLI, agent runtime, course platform, and public portals are **MIT-licensed**, while multi-tenant commercial platforms are **proprietary**.

---

## 1. Verified Repository Licenses

Checked directly from each repository's `LICENSE` file:

| Repository | `LICENSE` File | Role |
| :--- | :--- | :--- |
| `go` | MIT License (Open-Core Default) | 16 modular Go libraries (`pkg.krewire.com/go/*`; per-module `LICENSE` overrides) |
| `ts` | MIT License (Open-Core Default) | 9 TypeScript packages (`@krewire/*`; per-module `LICENSE` overrides) |
| `rs` | MIT License (Open-Core Default) | Rust libraries (per-module `LICENSE` overrides for paid modules) |
| `php` | MIT License (Open-Core Default) | PHP libraries (per-module `LICENSE` overrides for paid modules) |
| `py` | MIT License (Open-Core Default) | Python libraries (per-module `LICENSE` overrides for paid modules) |
| `krew` | MIT License | Unified developer CLI (`krew`) |
| `krewire` | MIT License | Documentation site (`docs.krewire.com`) |
| `agent` | MIT License | AI agent runtime and tooling |
| `course` | MIT License (Platform Code) | Interactive learning portal (`course.krewire.com`); paid course modules governed by separate content terms |
| `krewire.com` | MIT License | Main marketing website (`krewire.com`) |
| `krewire.github.io` | MIT License | Open-source community portal (`open.krewire.com`) |
| `auth` | Proprietary License | Identity & SSO platform (`auth.krewire.com`) |
| `cloud` | Proprietary License | Cloud PaaS control plane (`cloud.krewire.com`) |
| `dash` | Proprietary License | Developer workspace & dashboard (`dash.krewire.com`) |

---

## 2. Rules Protecting the Open Core

1. **Per-module licensing overrides:** In open-core library repositories, a module-level `LICENSE` file supersedes the root MIT license — allowing commercial/paid modules (`pro`, `team`, `enterprise`) to coexist cleanly without relicensing the free core.
2. **Zero runtime lock-in for free modules:** MIT-licensed libraries build and run without license keys, trials, or call-homes.
3. **Additive commercial boundary:** Proprietary platforms (`auth`, `cloud`, `dash`) never become a build dependency of open-source libraries.
4. **Check tiers with `krew`:** Inspect your project's open-core tier classification using `krew tier` (or `krew tier --json`).

---

Next: [**1.6 Contributing →**](/overview/contributing).
