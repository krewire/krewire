---
title: "Layered Pyramid & Invariants"
description: "Core architectural invariants: the Layer 0–5 pyramid, no upward dependencies and no cycles, same-layer imports while acyclic, the official-driver exception, peer decoupling via Bridge/Gateway, Single Source of Truth (SSOT), and the pure-Go rule."
date: "2026-11-09"
---

# Layered Pyramid & Invariants

<nav class="track-crumbs" aria-label="Architecture Deep-Dive track">
<span class="track-crumbs-label">Deep-Dive track</span>
<ol>
<li><a href="/architecture">Overview</a></li>
<li aria-current="step"><span>1 · Pyramid</span></li>
<li><a href="/architecture/ecosystem-dag">2 · Ecosystem DAG</a></li>
<li><a href="/architecture/scope-levels">3 · Scope levels</a></li>
<li><a href="/architecture/data-flow">4 · Data flow</a></li>
</ol>
</nav>

The Krewire codebase is governed by non-negotiable architectural invariants across all packages and workloads. They are enforced by tests, not by convention.

## 1. The Ecosystem Architectural Battery

The entire Krewire ecosystem flows through a unified architectural battery progression:

```text
Go Stdlib ──► Krewire Libraries ──► Krewire UI | Krewire Auth | Krewire Agent ──► Krewire Cloud ──► Krewire Dash
                                                                                                  (Unified Workspace)
```

Every stage in this progression is driven and composed through the `krew` developer CLI and configured via zero-configuration conventions.

## 2. The Ecosystem Pyramid (No Upward Dependencies)

Seen from the whole ecosystem, every repository sits on one layer of a pyramid (source: `krewire/docs/foundation/ecosystem-dag.md`):

```text
Layer 5: Unified Studio & Apex Portals     Dash (virtual workspace) · krewire.com · krewire.github.io
   ↓
Layer 4: Platform Engines & Cloud          Cloud (PaaS) ∥ Auth (IAM / SSO) ∥ Krew (AI agent)
   ↓
Layer 3: Universal Developer Driver & CLI (krew driven by zero-configuration conventions)
   ↓
Layer 2: UI Foundation & Domain Libraries  ui (.kiw components) · hub · krewire modules (web, orm, sec, …)
   ↓
Layer 1: Core Foundation & Kernel          model · errs · version · lifecycle
   ↓
Layer 0: Go Standard Library & OS Primitives
```

- **No upward dependencies:** a layer may import the same or a lower layer (`Layer N → Layer ≤ N`). Same-layer imports are allowed only while the graph stays acyclic; upward imports and every direct or indirect cycle are forbidden. Products and platforms on one layer stay isolated peers (section 4).
- **Kernel isolation:** `model` depends only on the standard library and `errs`.
- **CLI encapsulation:** no library or platform package may import `krew`. Generated user projects depend on Krewire libraries, never on the CLI.

## 3. Inside the Go Libraries (`krewire/go`)

The Krewire Go Libraries (`pkg.krewire.com/go/*`, repository `krewire/go`) apply the same idea module by module. The
normative rules are the [Dependency Policy](https://github.com/krewire/go/blob/main/docs/foundation/dependency-policy.md); this section summarizes them. Layers are numbered by the `id` in the
machine-readable contract `devtools/conformance/architecture.json`: **a higher layer has a larger number**, "upward"
means toward a larger number, "downward" toward a smaller one.

| Layer | Go Libraries modules (from the contract) | May import |
| :--- | :--- | :--- |
| 3 | `devtools`, `app` | Layers 0–2, and Layer 3 while acyclic |
| 2 | `api`, `data`, `security`, `messaging`, `observability`, `async`, `runtime`, `web`, `ui`, `tui`, `cloud`, `ai`, `mcp`, `testing` | Layers 0–1, and Layer 2 while acyclic |
| 1 | `core` | Layer 0, and Layer 1 while acyclic |
| 0 | Go standard library | — |

A library may import exactly three kinds of code: the **Go standard library**, **first-party Krewire Libraries on the
same or a lower layer**, and **approved official drivers** from the adapter package their exception record names.

| # | Rule | Validator rule |
| :--- | :--- | :--- |
| 1 | **Same-layer interoperability** — two libraries of one layer may import each other's packages while the graph stays acyclic. The former strict same-layer ban and "ranked" kernel ordering are obsolete. | — |
| 2 | **Downward imports** remain allowed. | — |
| 3 | **No upward imports** — never from a lower layer into a higher one, in production or test code. | `ARCH-L001` |
| 4 | **No cycles** — direct or indirect, within one layer or across layers, between modules or between packages, including cycles closed only by test imports. | `ARCH-L003`, `ARCH-L006` |
| 5 | **Product/platform peer isolation** is unchanged: products and platforms never import each other. | `ARCH-L002` |
| 6 | **No third-party code** except approved official drivers, and no `go.mod` requirement outside their recorded closure. `golang.org/x/...` is third-party. | `ARCH-P001`, `ARCH-P002` |

Dependency matrix (rows import, columns are imported):

| Importer \ Imported | Stdlib | `core` (L1) | Libraries (L2) | `devtools`, `app` (L3) | Products (L4/L5) | Approved driver | Other third-party |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `core` (L1) | ✓ | acyclic | ✗ upward | ✗ upward | ✗ upward | adapter only | ✗ |
| Libraries (L2) | ✓ | ✓ | acyclic | ✗ upward | ✗ upward | adapter only | ✗ |
| `devtools`, `app` (L3) | ✓ | ✓ | ✓ | acyclic | ✗ upward | adapter only | ✗ |
| Products (L4/L5) | ✓ | ✓ | ✓ | ✓ | ✗ between peers | own policy | own policy |

Examples:

- Allowed: `web/server` → `ui/components` (same layer, no path back); `data/orm` → `core/errors` (downward).
- Forbidden: `core/app` → `cloud/service` (upward); `ai` → `mcp` while `mcp` → `ai` (same-layer cycle); a `cloud`
  test importing `api` while `api` already reaches `cloud` (cycle through a test); `web` → `gopkg.in/yaml.v3`
  (third-party utility); importing a driver outside its adapter package.

### Official-driver exception

A **verified official driver** is a module whose canonical upstream owner is the vendor of the database or system, or
the project that system recognizes as its Go driver — verified from the module's `go.mod`, module-proxy origin,
repository owner, and license file, never from popularity or a "driver" name. It is imported only by its narrowest
adapter package (typically a blank import registering a `database/sql` driver), no driver type crosses that package's
API, and its exception record lists: module and packages, canonical source and owner, integration target, exact
version, license, maintenance and security review, transitive closure, rationale, maintainer, and review date. Utilities,
wrappers, ORMs, frameworks, and broad SDKs never qualify. The current records and their status are in the
[dependency audit](https://github.com/krewire/go/blob/main/docs/foundation/dependency-audit.md).

### Enforcement

`go run ./devtools/conformance/cmd/archcheck` in `krewire/go` checks every Go file of every module (all build tags, tests
included) against the contract and prints, for each violation, the importing package, the imported package, and the rule;
upward imports, cycles, and third-party imports have distinct messages. CI's `architecture` job runs it and fails on any
violation. Two older floors still hold: `core/errors` imports only the standard library, and no library imports `krew`.

## 4. Peer Decoupling & the Bridge/Gateway Pattern

Components on the same layer are **peers** and stay laterally independent:

- **Zero peer coupling:** parallel products (`dash`, `cloud`, `auth`, `krew`) never import each other's Go packages or private source trees.
- **Bridge & gateway mediation:** communication between peers, or with the horizontal capabilities, goes through standard interfaces:
  - **API gateway / reverse proxy** for HTTP and gRPC traffic with per-route authorization and rate limiting.
  - **Federated identity** — OpenID Connect, OAuth 2.0 bearer tokens, and public JWKS validation, with no shared database credentials.
  - **Event bus / SSE streams** for asynchronous notifications.
- **No mandatory coupling:** hosted `cloud` and `auth` are never prerequisites; `dash` runs self-hosted without them.

The [Ecosystem DAG](/architecture/ecosystem-dag) page lists the module edges that actually exist between the repositories today.

## 5. Single Source of Truth (SSOT)

A value the ecosystem must agree on is declared **once**, in the package that owns it:

- **Banned:** copying literal tables or constant lists into multiple files.
- **Banned:** re-deriving ordering logic that already has a canonical resolver.
- **Banned:** duplicating version strings in Markdown when they are declared in code.
- **Required:** one owner per fact; export the resolver instead of re-implementing it in consumers.

## 6. Pure Go (`CGO_ENABLED=0`)

Every library and workload binary must cross-compile to Linux, macOS (`darwin/arm64`), and Windows (`windows/amd64`) without a C toolchain. CI checks this with `CGO_ENABLED=0 go build ./...`. When an application needs a database driver, choose a pure-Go one — the [fullstack tutorial](/getting-started/fullstack-app-tutorial) uses `modernc.org/sqlite` for exactly this reason. That choice belongs to your application; inside the Krewire Go Libraries a third-party driver is allowed only under the official-driver exception (section 3).

---

**Next:** [**11.2 Ecosystem DAG →**](/architecture/ecosystem-dag)
