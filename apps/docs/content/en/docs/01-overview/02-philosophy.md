---
title: "Philosophy"
description: "The engineering philosophy, Three Pillars (Secure, Sustainable, Scalable), and practical rules that govern Krewire's codebase."
date: "2026-12-22"
---

# Philosophy

Krewire is built around one practical goal: **make it simple, affordable, and reliable for developers to build, own, and operate software that lasts.**

Every repository and module follows three pillars — **Secure**, **Sustainable**, and **Scalable** — backed by concrete rules enforced in code and CI.

---

## 1. The Three Pillars

| Pillar | What It Means in Practice | How Krewire Implements It |
| :--- | :--- | :--- |
| **Secure** | Safe defaults from the first commit. | Stdlib-first Go modules, downward-only dependency boundaries, typed config & env-based secrets (never hardcoded), path traversal guards, and explicit security/auth modules (`go/security`, `auth.krewire.com`). |
| **Sustainable** | Readable and cheap to run years from now. | `CGO_ENABLED=0` static binaries, embedded assets, independent `go.mod` / `package.json` per module, modular CSS & pure `.ts` browser code, and one unified quality gate. |
| **Scalable** | Add capability without rewriting. | Swappable data/cache/storage providers (`go/data/*`), decoupled services communicating via API/OIDC/events, and zero bytes paid for unused modules. |

---

## 2. Seven Practical Principles

### 1. Own Your Output
Applications compile to self-contained static binaries (`CGO_ENABLED=0`) with templates and static assets embedded via Go's `embed` package. Static sites and docs build cleanly into `.krewire/build/` as plain HTML, CSS, and JS you can host anywhere — no proprietary runtime required.

### 2. Cost Is a Design Decision
Every extra dependency adds build time, CI weight, CVEs, and hosting cost. Krewire keeps core modules lean and splits functionality into **16 independent Go modules** (`pkg.krewire.com/go/*`) and **9 TypeScript packages** (`@krewire/*`) so you only compile and deploy what you actually import.

### 3. One Clear Path
Instead of mixing four build tools for one product, Krewire standardizes on one developer CLI (**`krew`**) for scaffolding, building, bundling, testing, migrations, MCP, and deployment. Conventions handle the common case; explicit flags and `krewire.yaml` handle overrides.

### 4. Boring, Explicit, Auditable Code
Prefer explicit interfaces, structured errors, and Go's standard library (`net/http`, `html/template`, `context`, `log/slog`, `testing`) over clever reflection or hidden global state. A new teammate should be able to read a package top to bottom without decoding framework magic.

### 5. Modular Libraries, Never a Monolithic Lock-In
You own `main.go` and compose only the libraries you need — whether that is `go/web/docs` for documentation, `go/ui` for components, `go/data/orm` for SQL, or `go/app` for fullstack wiring. Libraries never import `krew` or product applications.

### 6. Clean Polyglot Boundaries
Each language stays where it is strongest, without duplication:
- **Go** (`go/`): backend services, `.kiw` parsing, SSR, CSS bundling, and static builds.
- **TypeScript** (`ts/ui/`): browser reactivity and DOM behaviors, transpiled and bundled into `assets/krewire.js`.
- **Single source of truth**: no duplicate inline `<style>` or `<script>` copies scattered across templates.

### 7. Ship in the Open, Verify with One Gate
Every Go change is verified with the same four checks before it ships:

```bash
gofmt -l .
go vet ./...
go test ./...
CGO_ENABLED=0 go build ./...
```

Docs, libraries, and portals live in version control, and changes are committed with Conventional Commits (`<type>(<scope>): <description>`).

---

## 3. Mapping Principles to Pillars

| Principle | Secure | Sustainable | Scalable |
| :--- | :---: | :---: | :---: |
| **1. Own Your Output** | ✓ | ✓ | |
| **2. Cost Is a Design Decision** | | ✓ | ✓ |
| **3. One Clear Path** | ✓ | ✓ | |
| **4. Boring, Explicit, Auditable Code** | ✓ | ✓ | |
| **5. Modular Libraries, Never Lock-In** | | ✓ | ✓ |
| **6. Clean Polyglot Boundaries** | | ✓ | ✓ |
| **7. Ship in the Open, One Gate** | ✓ | ✓ | |

---

Next: [**1.3 Krewire Workloads →**](/overview/krewire-workloads) or back to [**1.1 Why Krewire? ←**](/overview/why-krewire).
