---
title: "Overview"
description: "What Krewire is, what ships today across 16 Go modules and 9 TypeScript packages, and how to navigate the documentation."
date: "2026-12-22"
---

# Overview

Welcome to the **Krewire Documentation**.

**Krewire** is a modular **Go-first digital SDLC ecosystem** built around independent libraries (`pkg.krewire.com/go/*`), a thin browser TypeScript layer (`@krewire/*`), and a single developer CLI (**`krew`**).

Instead of bundling everything into one monolithic package, Krewire gives you **composable, single-purpose libraries** that build cleanly with `CGO_ENABLED=0`:

- **Web & Docs:** `.kiw` templates, SSR, radix routing, Markdown documentation (`krew build --target book`).
- **UI Library:** 102 `.kiw` components, modular prefix-free CSS with glassmorphism, and pure TypeScript browser modules.
- **App & Data:** Dependency container, typed config, ORM & migrations (`sqlite`, `postgres`, `mysql`), cache (`redis`), search, and storage.
- **TUI, Testing & AI:** Reactive terminal UI (`go/tui`), test harnesses (`go/app/testkit`, `@krewire/test`), and MCP/AI tooling (`krew mcp`).

---

## What is in this Chapter?

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">1.1</span>
      <h3 class="chapter-card-title">
        <a href="/overview/why-krewire">Why Krewire? <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      What toolchain problems Krewire solves, the exact libraries and commands implemented today, and why Go is the foundation.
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
      The Three Pillars (Secure, Sustainable, Scalable) and the engineering principles behind modular Go libraries.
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
      Overview of the workload kinds (<code>app</code>, <code>cli</code>, <code>site</code>, <code>book</code>, <code>worker</code>, <code>service</code>, <code>gateway</code>, <code>infra</code>).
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
      How to keep <code>krew</code> and independent Go modules up to date cleanly with predictable SemVer upgrades.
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
      Open-core boundaries separating MIT-licensed libraries and tooling from commercial platform services.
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
      Contributor workflow, downward-only module boundaries, conventional commits, and mandatory Go quality gates.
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
      Support ongoing maintenance through GitHub Sponsors, code and docs contributions, or production adoption.
    </p>
  </div>

</div>

---

## What Ships in the Ecosystem

Everything below is implemented and actively used to run Krewire's own portals (`krewire.com`, `docs.krewire.com`, `auth.krewire.com`, `dash.krewire.com`, `cloud.krewire.com`, `pkg.krewire.com`, `course.krewire.com`, `open.krewire.com`):

| Area | Modules / Tooling | Key Capabilities |
| :--- | :--- | :--- |
| **Go Libraries (16 modules)** | `pkg.krewire.com/go/*` (`ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `tui`, `ui`, `web`) | Independent `go.mod` per module; import only what you use. |
| **TypeScript Packages (9)** | `@krewire/*` (`ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`) | Browser reactivity, DOM behaviors, and JS/TS integration. |
| **UI Library** | `pkg.krewire.com/go/ui` + `@krewire/ui` | 102 `.kiw` components, prefix-free CSS (`go/ui/styles/src/`), glassmorphism tokens, pure `.ts` browser modules (`go/ui/ts/embedded/`). |
| **Docs & Static Sites** | `pkg.krewire.com/go/web/docs` + `krew build --target book` | Bilingual Markdown chapters (142 EN + 142 ID), search index, nav manifest, reading progress, and automatic SHA-256 asset hashing (`?v=<hash>`). |
| **Data & Storage** | `pkg.krewire.com/go/data` (`orm`, `db`, `sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`, `fs`, `file`) | Swappable drivers behind a shared query and migration workflow (`krew migrate`, `krew seed`). |
| **Single CLI** | `krew` | `new`, `init`, `dev`, `build`, `bundle`, `serve`, `run`, `test`, `verify`, `vet`, `fmt`, `migrate`, `seed`, `deploy`, `worker`, `gateway`, `mcp`, `compact`, `doctor`, `release`, `auth`. |

---

## Core Engineering Principles

1. **Downward-only modular dependencies:** Each library has its own `go.mod` or `package.json`. Libraries never import `krew` or product applications.
2. **Polyglot ownership without duplication:** Go handles SSR, `.kiw` parsing, CSS bundling, and backend services; browser interactivity lives strictly in TypeScript under `ts/ui/` and compiles into `assets/krewire.js`.
3. **No hardcoded secrets or stale caches:** Configuration and secrets come from typed config and environment variables. `krew build` emits assets into `.krewire/build/` and automatically appends 8-character SHA-256 `?v=<hash>` query strings.
4. **One quality gate:** Every Go change is expected to pass `gofmt -l .`, `go vet ./...`, `go test ./...`, and `CGO_ENABLED=0 go build ./...`.

---

## Documentation Roadmap

| Chapter | Title | Focus |
| :--- | :--- | :--- |
| **1.** | [**Overview**](/overview) | Ecosystem inventory, core principles, three pillars, and chapter guide. |
| **2.** | [**Getting Started**](/getting-started) | Quickstart, fullstack tutorial, installation, `.kiw` DSL, and Krewire Libraries guide. |
| **3.** | [**Workloads in Depth**](/workloads) | Guides for `app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, and `infra`. |
| **4.** | [**Core & Foundation Libraries**](/core-libraries) | Core model, config, lifecycle, validation, resilience, and Testing Library. |
| **5.** | [**Web & UI Libraries**](/web-ui) | HTTP router, `go/app` container, WASM runtime, UI Library, and TUI Library. |
| **6.** | [**Krewire UI & Design System**](/ui) | Modular CSS tokens, glassmorphism, TypeScript behaviors, and `.kiw` components. |
| **7.** | [**Data, Storage & Services**](/data-services) | ORM (`go/data/*`), caching, search, filesystem, object storage, mail, and payments. |
| **8.** | [**Security & Ecosystem Platforms**](/security-platforms) | Security controls, `auth`, `cloud`, `agent`, and `dash`. |
| **9.** | [**CLI Reference**](/cli-reference) | `krew` commands, configuration, and scripting. |
| **10.** | [**Guides & Best Practices**](/guides) | Deployment, operations, agentic development, and open-core licensing. |
| **11.** | [**Architecture Deep-Dive**](/architecture) | Dependency boundaries, repo DAG, scope levels, and data flow. |

---

## Next Steps

- Read [**1.1 Why Krewire? →**](/overview/why-krewire)
- Start building with [**2. Getting Started →**](/getting-started)
- Browse [**6. Krewire UI →**](/ui)
