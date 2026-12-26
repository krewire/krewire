---
title: "Why Krewire?"
description: "Why Go is the foundation, what Krewire actually ships today, and how modular libraries replace fragmented toolchains."
date: "2026-12-22"
---

# Why Krewire?

Building a real product usually forces you to maintain three or four languages, separate bundlers, mismatched configs, and fragile deployment pipelines.

Krewire replaces that sprawl with **modular Go libraries**, a **thin browser TypeScript layer**, and **one CLI (`krew`)** — with zero vendor lock-in and zero unused dependencies compiled into your binary.

---

## 1. The Problem It Solves

A typical web stack splits into disconnected toolchains as soon as a project grows:

```text
Typical Multi-Stack Project:
├── Web Frontend:    Separate JS runtime, bundler, and SPA framework
├── Backend API:     Go / Python / Node + separate ORM & auth setup
├── Docs Site:       Docusaurus / MkDocs / Hugo
├── Background Jobs: Celery + Redis or BullMQ
├── CLI / TUI Tool:  Separate language or ad-hoc scripts
└── Assets & Cache:  Manual hash/version wiring across build tools
```

The cost shows up immediately:

- **Context switching** across languages, config formats, and build systems.
- **Heavy dependency trees** where a single `npm install` pulls thousands of transitive packages into CI and production.
- **Rewrite tax** when a static site needs auth, a database, or interactive components.

---

## 2. What Krewire Actually Ships Today

Every capability below is implemented and used in production across Krewire's own portals (`krewire.com`, `docs.krewire.com`, `auth.krewire.com`, `dash.krewire.com`, `cloud.krewire.com`, `pkg.krewire.com`, `course.krewire.com`, `open.krewire.com`):

| Need | Actual Package / Command | What You Get |
| :--- | :--- | :--- |
| **Static Docs & Books** | `krew build --target book` (`pkg.krewire.com/go/web/docs`) | Markdown chapters, bilingual i18n, search index, nav manifest, reading progress, and automatic SHA-256 asset hashing (`?v=<hash>`). |
| **Static Sites & SSR** | `krew build` (`pkg.krewire.com/go/web/http`, `router`, `server`) | `.kiw` templates, server-side rendering, radix routing, and static asset bundling via `krew bundle`. |
| **UI Library** | `pkg.krewire.com/go/ui` + `@krewire/ui` | **102 `.kiw` components**, modular CSS tokens & glassmorphism (`go/ui/styles/src/`), and pure TypeScript browser modules (`go/ui/ts/embedded/`). |
| **Application Runtime** | `pkg.krewire.com/go/app` + `@krewire/app` | Dependency container, typed config, HTTP/data/mail/worker wiring, security helpers, and scaffold utilities. |
| **Database & ORM** | `pkg.krewire.com/go/data` (`orm`, `db`, `sqlite`, `postgres`, `mysql`, `redis`, `cache`, `search`, `storage`, `fs`) | One query & migration workflow (`krew migrate`, `krew seed`) with swappable database and cache drivers. |
| **TUI Library** | `pkg.krewire.com/go/tui` + `@krewire/tui` | Reactive terminal components and CLI prompt tooling. |
| **Testing Library** | `pkg.krewire.com/go/app/testkit` + `@krewire/test` | Reusable test harnesses alongside standard `go test` and `krew test`. |
| **WebAssembly** | `krew build --target wasm` (`pkg.krewire.com/go/runtime`) | Compile interactive Go modules directly to WASM when needed. |
| **AI & MCP** | `pkg.krewire.com/go/mcp`, `pkg.krewire.com/go/ai`, `krew mcp` | Built-in Model Context Protocol server and agent tooling for coding assistants. |
| **Single CLI** | `krew` | `new`, `init`, `dev`, `build`, `bundle`, `serve`, `run`, `test`, `verify`, `vet`, `fmt`, `migrate`, `seed`, `deploy`, `worker`, `gateway`, `mcp`, `compact`, `doctor`, `release`, `auth`. |

---

## 3. Repository Footprint

Krewire is organized as **independent, downward-only libraries** — never a monolithic dependency blob:

- **16 Go modules** under `pkg.krewire.com/go/*`: `ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `tui`, `ui`, `web`.
- **9 TypeScript packages** under `@krewire/*`: `ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`.
- **142 bilingual docs chapters** (EN at `/` and ID at `/id/`) built directly with `krew build --target book`.

Each module owns its own `go.mod` or `package.json`. If you only need `go/data/orm` or `go/web/docs`, you do not pull `ai`, `cloud`, or `worker` into your build.

---

## 4. The Three Pillars: Secure, Sustainable, Scalable

| Pillar | Concrete Implementation in Krewire |
| :--- | :--- |
| **Secure** | Stdlib-first Go modules, typed config & env-based secrets (no hardcoded credentials), path traversal guards, and explicit security/auth modules (`go/security`, `auth.krewire.com`). |
| **Sustainable** | `CGO_ENABLED=0` static binaries, zero-config `krew build` output in `.krewire/build/`, automatic asset content hashing (`?v=<8-char-sha256>`), and one quality gate (`gofmt`, `go vet`, `go test`, `go build`). |
| **Scalable** | Independent modules and swappable providers (`sqlite` ↔ `postgres` ↔ `mysql`, local `fs` ↔ `storage`, in-memory ↔ `redis`) so growth is additive instead of a rewrite. |

---

## 5. Why Go as the Foundation?

1. **Production-ready stdlib:** `net/http`, `html/template`, `embed`, `context`, `log/slog`, and `testing` cover most infrastructure needs without heavy third-party stacks.
2. **Single static binary (`CGO_ENABLED=0`):** Code, templates, and assets ship as one portable artifact with no runtime version manager (`nvm`, `venv`) on the server.
3. **One tooling gate:** `gofmt -l .`, `go vet ./...`, `go test ./...`, and `CGO_ENABLED=0 go build ./...` apply uniformly across every Go module.
4. **Fast compile & built-in concurrency:** Services compile in seconds and handle concurrent I/O natively with goroutines.
5. **Browser TS where browsers need it:** Client interactivity and DOM behaviors live in pure TypeScript under `ts/ui/` and are bundled cleanly into `assets/krewire.js` — never mixed as unmaintained inline JS strings inside Go templates.

---

## 6. How Growth Works (Without Rewrites)

Start with the smallest module you need and add capabilities only when requirements justify them:

1. **Docs / Static site:** `go/web/docs` or `krew build` → `.krewire/build/` with hashed `krewire.css` & `krewire.js`.
2. **Interactive UI:** Add `.kiw` components from `go/ui/components` and TypeScript behaviors from `@krewire/ui` (or `krew build --target wasm`).
3. **Fullstack app:** Compose `go/app`, `go/web`, and `go/data` into one Go binary with SQLite or PostgreSQL and `krew migrate`.
4. **Distributed services:** Add `go/async`, `go/messaging`, `go/observability`, `go/cloud`, and `krew worker` / `krew gateway` as traffic grows.

No rewrite between stages. Unused modules cost zero bytes.

---

Next: [**1.2 Philosophy →**](/overview/philosophy) or [**1.3 Krewire Workloads →**](/overview/krewire-workloads).
