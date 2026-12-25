---
title: "Open Core & Licensing"
description: "How Krewire's open-core boundary works today: MIT-licensed public repositories, the tier classification in model, the design rules that protect the free core, and what is not yet defined."
date: "2026-11-09"
---

# Open Core & Licensing

Krewire is a mixed-license ecosystem with an **open-core** design: the public core repositories are MIT-licensed, and the enterprise and internal platforms are proprietary. Krewire as a whole is not a single open-source project; each repository is licensed by its own `LICENSE` file. This guide describes the licensing boundary **as it exists today** and separates it from what is not yet defined.

---

## 1. What is licensed today

| Layer | Repositories | License |
| :--- | :--- | :--- |
| Open-source core | `krewire`, `hub`, `ui`, `tui`, `agent`, `krew`, `krewire.com`, `krewire.github.io` | MIT License (public) |
| Enterprise & internal platforms | `auth`, `cloud`, `dash`, `internal` | Proprietary License (all rights reserved; not open source or free to use/redistribute without permission) |

See the repository LICENSE files.

---

## 2. The tier classification (`model`)

`model` defines four ordered tiers — `free` → `pro` → `team` → `enterprise` — and `krew tier [--json] [--check <tier>]` reports a project's tier posture and can assert that it stays within a tier (for example `krew tier --check free`).

```text
┌──────────────────────────────┐
│  4. enterprise               │
├──────────────────────────────┤
│  3. team                     │
├──────────────────────────────┤
│  2. pro                      │
├──────────────────────────────┤
│  1. free  ← the entire core  │
└──────────────────────────────┘
```

The Modular Go Libraries (`Krewire Libs`) declare `Tier = model.TierFree` in `version.go`: all code in `krewire/krewire` is 100% open source, and all packages are free-tier by default.

| Tier | Status |
| :--- | :--- |
| **`free`** | The whole public core. MIT-licensed. |
| **`pro`** | Defined as a classification only. No packages, license, or price are published. |
| **`team`** | Defined as a classification only. No packages, license, or price are published. |
| **`enterprise`** | Defined as a classification only. No packages, license, contract terms, or price are published. |

Pricing, commercial license models, and support terms for higher tiers are **not yet defined**. Any future definition will be published, with an owner and date, on the project public documentation.

---

## 3. Design rules that protect the free core

These rules are Krewire's stated design commitments for the open-core boundary:

### Rule 1: Zero Runtime Lock-in
A project referencing only `free` packages must **build, deploy, and run with zero license keys or cloud call-homes**. There is no trial expiration or hidden limit on the free tier. The network calls that the core CLI does make are listed in the repository documentation.

### Rule 2: Additive Wrapper Boundaries
Any future paid module may wrap, harden, or optimize a `free` module, but must **never be a prerequisite for a free module**.

### Rule 3: Strict Hierarchy Subsets
Each tier is a superset of the tier below it: `pro` includes all of `free`, `team` includes all of `pro` and `free`, and `enterprise` includes all lower tiers.
