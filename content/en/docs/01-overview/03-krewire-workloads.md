---
title: "Krewire Workloads"
description: "In-depth guide to Krewire's 8 official workload kinds (app, cli, site, book, worker, service, gateway, infra) and zero-configuration shape detection."
date: "2026-12-02"
---

# Krewire Workloads

Krewire unifies eight distinct architectural workload kinds under one command-line interface (**`krew`**) with **zero-configuration shape detection**.

Instead of requiring boilerplate manifest files, `krew` inspects your repository structure (`pages/`, `content/`, `go.mod`, entrypoints) and automatically infers project identity, build targets, hybrid documentation mounts (`/docs`), and i18n locales (`content/<locale>/docs`). An zero-configuration conventions is only needed when you want to override defaults (such as a custom port, base path, or gateway route table).

---

## The 8 Workloads Matrix

| Workload | Kind Name | Primary Use Case | CLI Execution | Key Packages |
| :--- | :--- | :--- | :--- | :--- |
| **Fullstack Monolith** | `app` | Web applications, SSR, JSON APIs, sessions, database access | `krew run`, `krew dev`, `krew build` | `web`, `app`, `orm`, `ui`, `hub/*` |
| **Terminal CLI & TUI** | `cli` | Command-line utilities, interactive developer TUIs | `krew run`, `krew new my-cli --cli` | `tui/core`, `tui/term`, `errs` |
| **Static Site (SSG)** | `site` | Landing pages, marketing websites, blogs, portfolios | `krew build`, `krew dev` | `web/ssg`, `ui/kiw`, `ui/styles`, `ui/ts` |
| **Technical Book** | `book` | Multi-chapter documentation, books, software manuals | `krew build --target book`, `krew dev` | `book` |
| **Background Worker** | `worker` | Asynchronous job queues, cron schedules, retries, DLQ | `krew worker` | `resilience`, `cloud` |
| **Microservice** | `service` | Distributed RPC/HTTP APIs, service registry, tracing | `krew run`, `krew dash` | `cloud`, `resilience`, `observe` |
| **Cloud Infra (IaC)** | `infra` | Provider-agnostic cloud resource provisioning (AWS/K8s) | `krew deploy --target infra` | `cloud` |
| **API Gateway** | `gateway` | Declarative reverse proxy, per-route middleware, load balancing | `krew gateway`, `krew run` | `web/gateway` |

---

## 1. Fullstack Monolith (`app`)

The `app` workload produces a single, self-contained static Go binary (`CGO_ENABLED=0`) that embeds static assets, templates, database migrations, and HTTP routing:

### Characteristics

- **Zero External Dependencies:** Built on Go's `net/http` and `embed.FS`. No external web servers (e.g., Apache, Nginx) required for local development or single-binary deployment.
- **Integrated Template Engine:** Server-Side Rendering (SSR) via `html/template` or compiled `.kiw` components with **KrewireCSS** and **KrewireTS**.
- **REST & JSON APIs:** Expressive radix routing (`router`) with groups, parameter binding, and RFC 7807 Problem Details.
- **Pluggable Persistence:** Write queries with `orm` and swap SQLite, PostgreSQL, MySQL, or Redis via `hub/*` adapters without changing business logic.

### Scaffolding & Running

```bash
krew new my-app --app
cd my-app
krew dev   # Live reload during development
krew run   # Run the compiled application
```

---

## 2. Terminal CLI & TUI (`cli`)

The `cli` workload is tailored for building command-line utilities, developer tools, and rich interactive terminal user interfaces:

### Characteristics

- **Pure-Go Terminal Model:** Powered by `tui/core` and `tui/term` with zero external dependencies, `NO_COLOR`/`TERM=dumb` detection, and CSI/OSC escape sanitization.
- **Flag Parsing & Suggestions:** Command/subcommand dispatch, progressive disclosure `--help` generation, fuzzy command suggestions, and POSIX exit-code discipline (`errs`).
- **Structured Logging:** Integrated with Go's `log/slog` for structured, colorized terminal output.

### Scaffolding & Running

```bash
krew new my-cli --cli
cd my-cli
krew run -- --verbose
```

---

## 3. Static Site Generator (`site`)

The `site` workload provides an ultra-fast static site generator powered by the `.kiw` component DSL:

### Characteristics

- **File-Based Routing:** `pages/index.kiw` serves `/`; `pages/about.kiw` serves `/about`.
- **Zero Toolchain Overhead:** Emits semantic HTML, scoped **KrewireCSS** (`kui-*` tokens and utilities), and optional tree-shaken **KrewireTS** (`data-kui-*` reactivity, transitions, and scroll-reveal) with no Node.js required.
- **Optional Tailwind Bridge:** Automatically bridges Tailwind CSS via `hub/tailwind` when a Tailwind configuration is present.
- **Incremental Builds:** Fast rebuilds during `krew dev` with live reload into `.krewire/build`.

### Scaffolding & Running

```bash
krew new my-site --site
cd my-site
krew dev   # Starts dev server at localhost:8080 with live reload
krew build # Outputs static bundle to .krewire/build
```

---

## 4. Technical Book (`book`)

The `book` workload transforms Markdown manuscripts into responsive, searchable documentation portals via the integrated `book` engine:

### Characteristics

- **Automated Chapter Numbering:** Numbered directory and file prefixes (`01-overview/01-why-krewire.md`) map automatically to `1. Overview`, `1.1 Why Krewire?`, sidebar navigation, and prev/next pagers.
- **Zero-Config i18n Discovery:** Placing localized trees under `content/<locale>/docs` (e.g., `content/en/docs`, `content/id/docs`) automatically configures multilingual routing and `<html lang>` tags.
- **Hybrid Site Coexistence:** When both `pages/` and `content/` exist in a project, `krew` automatically mounts the book at `/docs/` with TOC enabled while the `site` landing page owns `/`.
- **Dark/Light Theming:** Persistent theme switcher syncing with OS preferences via `localStorage`.

### Scaffolding & Running

```bash
krew new my-docs --book
cd my-docs
krew dev
```

---

## 5. Background Worker (`worker`)

The `worker` workload runs background asynchronous job processors, distributed task queues, and scheduled cron jobs:

### Characteristics

- **Robust Retries & Backoff:** Configurable exponential backoff, jitter, and maximum retry attempts.
- **Dead-Letter Queues (DLQ):** Failed jobs are safely quarantined for inspection and replay.
- **Graceful Shutdown:** Respects OS signals (`SIGINT`, `SIGTERM`), draining active tasks cleanly via `lifecycle` before exit.

### Scaffolding & Running

```bash
krew new my-worker --worker
cd my-worker
krew worker --queue memory
```

---

## 6. Microservice (`service`)

The `service` workload equips high-throughput Go microservices with cloud-native distributed service patterns:

### Characteristics

- **Service Registry & Discovery:** Clean discovery and routing integrations across distributed topologies.
- **Resilience Primitives:** Built-in circuit breakers, request timeouts, retries, and concurrency bulkheads (`resilience`).
- **Distributed Tracing & Metrics:** Native OpenTelemetry (OTel) instrumentation (`observe`) with W3C `traceparent` propagation.

### Scaffolding & Running

```bash
krew new my-service --service
cd my-service
krew run
```

---

## 7. Cloud Infrastructure as Code (`infra`)

The `infra` workload allows developers to declare cloud architecture directly in Go:

### Characteristics

- **Declarative Go Structs:** Define compute clusters, networking, databases, and object storage using typed Go declarations instead of HCL or YAML.
- **Deterministic Planning:** `krew deploy --target infra --plan` generates an execution graph with zero side effects before applying.
- **Provider Support:** Multi-cloud drivers covering AWS and Kubernetes topologies.

### Scaffolding & Running

```bash
krew new my-infra --infra
cd my-infra
krew deploy --target infra --plan
krew deploy --target infra
```

---

## 8. API Gateway (`gateway`)

The `gateway` workload is a standalone reverse proxy that fronts one or more upstream services with a declarative route table:

### Characteristics

- **Declarative Routing:** Exact and prefix routes, per-route method matching, and either a fixed `target_url` or a registry-resolved `service`.
- **Per-Route Middleware:** CORS, tracing, timeout, rate limiting, and circuit breaking composed per route.
- **Service Discovery:** Round-robin balancing over registered endpoints; an unavailable upstream returns `502` with a structured Problem JSON body.
- **One Route Table, Two Runners:** `krew run` executes the project binary; `krew gateway` runs the gateway directly without a rebuild.

### Running

```bash
krew gateway --port 8080 --routes "/api=user-service"
```

> [!NOTE]
> Client-side WebAssembly is a **library**, not a workload kind. `runtime` compiles Go to WASM inside an `app` or `site` project via `krew build --target wasm` — see [Web Runtime & WASM](/web-ui/web-runtime). For lightweight declarative DOM interactivity without WASM, `.kiw` components use **KrewireTS** (`ui/ts`).

---

## Summary

With zero-configuration shape detection, Krewire adapts automatically to the directories and Go modules in your repository while keeping all 8 workload kinds under one consistent CLI (`krew`) and pure-Go toolchain.

Proceed to [**1.4 Upgrade Guide →**](/overview/upgrade-guide) to understand versioning, zero-config migration, and dependency updates.
