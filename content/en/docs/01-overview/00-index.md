---
title: "Overview"
description: "Welcome to Krewire — Modular Go Libraries for Every Workload. Learn the 12-repo ecosystem, 6-layer architecture, zero-configuration workflow, philosophy, and 8 workloads."
date: "2026-12-02"
---

# Overview

Welcome to the **Krewire Documentation**.

**Krewire** is an open-source, end-to-end **digital SDLC ecosystem** delivered as **Modular Go Libraries**: independent, single-purpose, pure-Go (`CGO_ENABLED=0`) packages you compose behind one CLI (**`krew`**) with **zero-configuration defaults** (and `krew` CLI flags) to build, test, and deploy **eight distinct workloads**:

1. **Fullstack Web Monoliths (`app`)**
2. **Terminal Interfaces & TUIs (`cli`)**
3. **High-Speed Static Sites (`site`)**
4. **Structured Documentation Books (`book`)**
5. **Background Workers & Job Queues (`worker`)**
6. **Distributed Microservices (`service`)**
7. **Cloud Infrastructure as Code (`infra`)**
8. **API Gateways (`gateway`)**

---

## What is in this Chapter?

This **Overview** chapter introduces you to the ecosystem map, core philosophy, technical architecture, and developer workflow of Krewire:

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.1</span>
      <h3 class="chapter-card-title">
        <a href="/overview/why-krewire">Why Krewire? <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Understand how Krewire solves modern toolchain fragmentation, replaces multi-language stacks, and enables progressive system growth without rewrites.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.2</span>
      <h3 class="chapter-card-title">
        <a href="/overview/philosophy">Philosophy <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Explore the core philosophy, the Three Pillars (Secure, Sustainable, Scalable), and the seven engineering tenets driving Krewire.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.3</span>
      <h3 class="chapter-card-title">
        <a href="/overview/krewire-workloads">Krewire Workloads <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Deep dive into the 8 official workload kinds (<code>app</code>, <code>cli</code>, <code>site</code>, <code>book</code>, <code>worker</code>, <code>service</code>, <code>gateway</code>, <code>infra</code>) and zero-config shape detection.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.4</span>
      <h3 class="chapter-card-title">
        <a href="/overview/upgrade-guide">Upgrade Guide <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Learn the SemVer zero-breakage promise, zero-configuration migration (optional <code>zero-configuration conventions</code>), and how to update <code>krew</code> and Go modules.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.5</span>
      <h3 class="chapter-card-title">
        <a href="/overview/licensing">Licensing <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Inspect verified repository licenses, open-core tier classifications in <code>model</code>, and the rules protecting the free core.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.6</span>
      <h3 class="chapter-card-title">
        <a href="/overview/contributing">Contributing <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Follow the contributor workflow, 6-layer architectural invariants, conventional commits, and mandatory quality gates.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.7</span>
      <h3 class="chapter-card-title">
        <a href="/overview/sponsorship">Sponsorship <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Support sustainable open-source maintenance via GitHub Sponsors, code and documentation contributions, or production adoption.
    </p>
  </div>

</div>

---

## Ecosystem Map & 6-Layer Architecture

Krewire is organized across **12 repositories** structured into a strict **6-Layer Pyramid** with downward-only dependencies (`Layer N → Layer < N`) and zero lateral peer coupling:

```text
Layer 5: Apex Portals & Workspaces
         dash (13 modules), krewire.com (site + docs + mcp), krewire.github.io, internal
   ↓
Layer 4: Enterprise Engines & PaaS
         cloud (13 modules: runner, supervisor, gateway, controlplane, mtls, secrets)
         auth  (12 modules: identity, rbac, sso, webauth, delegation, audit)
   ↓
Layer 3: Universal Developer Driver & CLI
         krew  (4 modules: cli, core, conformance, version)
   ↓
Layer 2: Domain Libraries, UI, TUI, Agent & Adapters
         krewire (35 stdlib modules: web, orm, book, router, runtime, cache, sec, ...)
         hub     (9 port/adapters: sqlite, postgres, mysql, redis, svelte, tailwind, vue, plugin, resolver)
         ui      (11 modules: 66 .kiw components, KrewireCSS styles, KrewireTS runtime, dsl, kiw, form)
         tui     (2 modules: core, term)
         agent   (3 modules: core, conformance, version)
   ↓
Layer 1: Core Foundation & Kernel
         model, lifecycle, errs, version
   ↓
Layer 0: Go Standard Library & OS Primitives (net/http, html/template, embed, crypto, slog)
```

Every Go repository follows the **Pure Multi-Module Monorepo** invariant: there is **no root `go.mod`**. Each package lives in `<repo>/<module>/go.mod` and is coordinated locally through `go.work`, so projects import and compile only the modules they actually use.

---

## Three Pillars

Everything Krewire ships is held to three pillars — **secure**, **sustainable**, and **scalable** — the filter a capability must pass before it lands:

| Pillar | In one line |
| :--- | :--- |
| **Secure** | Security is the default: a stdlib-first dependency graph, `SafePath` traversal guards, OWASP/CWE-aligned controls, and secrets referenced via `${env:NAME}` — never stored. |
| **Sustainable** | Near-zero cost, engineered: single `CGO_ENABLED=0` static binaries (10–30 MB RAM design target, not yet benchmarked), opt-in batteries, and a permanent MIT open-core foundation. |
| **Scalable** | Growth without rewrite: the progressive pipeline from static site to services and infra, from a $5 VPS to hyperscale. |

## Core Tenets

Krewire is engineered around four guiding tenets:

1. **Go as the Architectural Foundation:** Standard Go (`net/http`, `html/template`, `embed`, `context`, `log/slog`, `flag`) powers every layer. Third-party drivers (`sqlite`, `postgres`, `mysql`, `redis`) and frontend bridges (`svelte`, `tailwind`, `vue`) are strictly isolated in `hub/*`, keeping `krewire/*` on the Go standard library (exception: `krewire/web` image and minification dependencies).
2. **Modular at Every Scope (SRP & SoC):** Engineered using strict Single Responsibility and High Cohesion principles across five scopes (`Workspace ⊃ Module ⊃ Domain ⊃ Service ⊃ Unit`). Start with a simple modular monolith and extract services or workers as traffic scales — without rewriting business logic.
3. **Zero JavaScript Toolchain Fatigue:** Build static sites, documentation portals, and fullstack apps with `.kiw` components, **KrewireCSS** (`kui-*` scoped styles and tokens), and **KrewireTS** (`data-kui-*` zero-dependency reactivity, enter/leave transitions, and scroll-reveal), or compile Go to WebAssembly (`runtime`) — all without Node.js, `npm`, or `node_modules`.
4. **Zero-Configuration Developer Experience:** Manage your entire software lifecycle through **one CLI binary (`krew`)**. `krew` auto-detects your project shape (`pages/`, `content/`, `go.mod`, i18n locales) and infers sensible defaults automatically; zero-configuration conventions is completely optional and only needed for custom overrides.

---

## Documentation Roadmap

Explore the comprehensive manual for the Krewire ecosystem:

| Chapter | Title | Focus |
| :--- | :--- | :--- |
| **1.** | [**Overview**](/) | Ecosystem map, 6-layer architecture, core tenets, three pillars, and workloads overview. |
| **2.** | [**Getting Started**](/getting-started) | The beginner track: quickstart, fullstack app tutorial, installation, zero-config defaults, and `.kiw` DSL. |
| **3.** | [**Workloads in Depth**](/workloads) | Detailed architecture and guides for all 8 workloads (`app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, `infra`). |
| **4.** | [**Core & Foundation Libraries**](/core-libraries) | Fundamental domain model, kernel lifecycle supervisor, config, validation, resilience, and testing. |
| **5.** | [**Web & UI Libraries**](/web-ui) | Radix HTTP router, application container, WebAssembly runtime, and TUI Library. |
| **6.** | [**Krewire UI & Design System**](/ui) | KrewireCSS, KrewireTS, design tokens, and all 66 `.kiw` components with live previews. |
| **7.** | [**Data, Storage & Services**](/data-services) | Multi-driver ORM (`hub/*` adapters), object storage, virtual filesystem, caching, transactional mail, and payments. |
| **8.** | [**Security & Ecosystem Platforms**](/security-platforms) | Security controls, `auth` IAM platform, `cloud` hybrid PaaS, `agent` AI engine, and `dash` virtual workspace. |
| **9.** | [**CLI Reference**](/cli-reference) | Complete `krew` command catalog, `krew` CLI flag schema, and task automation. |
| **10.** | [**Guides & Best Practices**](/guides) | Architectural design invariants, open-core licensing rules, and production deployment playbooks. |
| **11.** | [**Architecture Deep-Dive**](/architecture) | Platform engineering: layered pyramid, ecosystem DAG, scope levels, and data flow. |

---

## Next Steps

To begin building with Krewire, explore the subchapters in order:

- Proceed to [**1.1 Why Krewire? →**](/overview/why-krewire)
- Jump to [**2. Getting Started →**](/getting-started)
- Or dive into [**3. Workloads in Depth →**](/workloads)
