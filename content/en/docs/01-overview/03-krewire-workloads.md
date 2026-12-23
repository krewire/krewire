---
title: "Krewire Workloads"
description: "Practical overview of the workload patterns supported by Krewire Libraries and the krew CLI."
date: "2026-12-22"
---

# Krewire Workloads

Krewire uses **one CLI (`krew`)** and **independent modular libraries** (`pkg.krewire.com/go/*`, `@krewire/*`) to cover common software workloads without mixing unrelated toolchains.

---

## Workload Matrix

| Workload | Primary Use Case | CLI Command | Key Modules |
| :--- | :--- | :--- | :--- |
| **`app`** | Fullstack web apps, SSR, JSON APIs, sessions, database | `krew dev`, `krew run`, `krew build` | `go/app`, `go/web`, `go/data`, `go/ui` |
| **`cli`** | Command-line tools and interactive terminal UIs | `krew run`, `krew new my-cli --cli` | `go/tui`, `go/core` |
| **`site`** | Static landing pages, marketing sites, portfolios | `krew dev`, `krew build` | `go/ui`, `go/web`, `@krewire/ui` |
| **`book`** | Multi-chapter Markdown docs & bilingual manuals | `krew build --target book` | `go/web/docs`, `go/ui` |
| **`worker`** | Background jobs, queues, retries, scheduled tasks | `krew worker` | `go/async`, `go/messaging`, `go/app/worker` |
| **`service`** | HTTP/API microservices with tracing and resilience | `krew run` | `go/api`, `go/cloud`, `go/observability` |
| **`gateway`** | Reverse proxy & API routing front door | `krew gateway` | `go/web`, `go/cloud` |
| **`infra`** | Go-declared infrastructure plans & deployment | `krew build --target infra`, `krew deploy` | `go/cloud`, `go/app/infra` |

---

## 1. Fullstack Web App (`app`)

Builds a self-contained static Go binary (`CGO_ENABLED=0`) with embedded `.kiw` templates, bundled CSS/JS, HTTP routing, and database access.

- **Routing & SSR:** `pkg.krewire.com/go/web/http`, `router`, `server`.
- **Persistence:** `pkg.krewire.com/go/data/orm` with swappable drivers (`sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`).
- **UI Library:** 102 `.kiw` components (`pkg.krewire.com/go/ui/components`) with prefix-free CSS and glassmorphism tokens.
- **Database CLI:** `krew migrate` and `krew seed`.

```bash
krew new my-app --app
cd my-app
krew dev
krew build
```

---

## 2. Terminal CLI & TUI (`cli`)

Builds Go command-line utilities and interactive terminal interfaces using the **TUI Library** (`pkg.krewire.com/go/tui`, `@krewire/tui`).

```bash
krew new my-cli --cli
cd my-cli
krew run -- --help
```

---

## 3. Static Site (`site`)

Renders `.kiw` pages and components into static HTML, CSS, and JS under `.krewire/build/`.

- **Single bundled output:** `assets/krewire.css` and `assets/krewire.js` generated via `krew bundle` / `krew build`.
- **Automatic cache busting:** `krew build` appends 8-char SHA-256 `?v=<hash>` query strings to stylesheet and script links.
- **No Node.js required for consumers:** Go-First builds and embeds assets directly.

```bash
krew new my-site --site
cd my-site
krew dev
krew build
```

---

## 4. Documentation Book (`book`)

Converts numbered Markdown directories (such as `01-overview/01-why-krewire.md`) into a searchable static documentation site via `pkg.krewire.com/go/web/docs`.

- **Bilingual i18n:** Run `krew build --target book` per locale (for example EN at `/` and ID at `/id/`).
- **Built-in reader features:** Sidebar navigation, chapter search, prev/next pagers, reading progress, and glassmorphic lesson-section grids.
- **Automatic asset hashing:** Emits `?v=<8-char-sha256>` on `assets/krewire.css` and `assets/krewire.js` links automatically.

```bash
krew build --target book --input content/en/docs --output .krewire/build --base /
krew build --target book --input content/id/docs --output .krewire/build/id --base /id/
```

---

## 5. Background Worker (`worker`)

Runs asynchronous job processors and queues using `pkg.krewire.com/go/async`, `pkg.krewire.com/go/messaging`, and `pkg.krewire.com/go/app/worker`.

```bash
krew worker
```

---

## 6. Microservice (`service`)

Uses `pkg.krewire.com/go/api`, `pkg.krewire.com/go/cloud`, `pkg.krewire.com/go/security`, and `pkg.krewire.com/go/observability` to build standalone HTTP/API services that communicate via API, OIDC, or events — with no lateral peer coupling.

---

## 7. API Gateway (`gateway`)

Runs a reverse proxy / API front door via `krew gateway` for routing traffic to upstream services.

```bash
krew gateway
```

---

## 8. Infrastructure (`infra`)

Targets infrastructure declarations via `krew build --target infra` and `krew deploy` using `pkg.krewire.com/go/cloud` and `pkg.krewire.com/go/app/infra`.

> [!NOTE]
> Client-side **WebAssembly** is a build target inside an `app` or `site` project (`krew build --target wasm` using `pkg.krewire.com/go/runtime`), not a separate workload kind.

---

Next: [**1.4 Upgrade Guide →**](/overview/upgrade-guide).
