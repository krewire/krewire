---
title: "Directory Structure"
description: "Complete, uniform, domain-first project directory standard from small prototypes to production systems."
date: "2026-12-26"
---

# Directory Structure

Every Krewire project uses one uniform, **domain-first** layout designed to scale from minimal prototypes to production systems without reorganizing folders later.

> **Start minimal, grow in place**: begin with only the directories you need (`cmd/`, `app/config/`, `app/modules/`, `views/`, `public/`, `data/`). Add optional folders (`api/`, `resources/`, `deploy/`, `tests/e2e/`, `app/jobs/`) only when the project requires them.

---

## 1. Full Production Project Layout

```text
my-app/
├── .github/                  # CI/CD workflows, PR/issue templates, CODEOWNERS
├── .env.example              # Documented environment variable keys
├── .env                      # Local secret overrides (git-ignored)
├── .editorconfig             # Shared editor formatting rules
├── .gitattributes            # Line-ending & binary rules
├── .gitignore                # Ignores .env, .krewire/, data/
├── go.mod                    # Go module definition
├── go.sum                    # Dependency checksums
├── krewire.yaml              # Project metadata & workload settings
├── Makefile                  # Optional task shortcuts (build, test, lint, deploy)
├── README.md                 # Project overview & quickstart
├── SECURITY.md               # Vulnerability disclosure policy
├── CHANGELOG.md              # Release history
├── LICENSE
│
├── cmd/                      # Thin executable entry points (wire & run)
│   ├── my-app/main.go        # Primary server or CLI binary
│   └── worker/main.go        # Optional dedicated worker/scheduler binary
│
├── app/                      # Domain-first application code
│   ├── config/               # Typed configuration (pkg.krewire.com/go/config)
│   │   ├── config.go         # Defaults < YAML file < env overrides
│   │   ├── config_test.go
│   │   ├── app.yaml          # Optional non-secret default config
│   │   └── app.production.yaml # Optional environment override
│   ├── providers/            # Service provider registration & lifecycle hooks
│   ├── modules/              # Vertical domain slices
│   │   └── orders/           # Example feature module
│   │       ├── entity.go     # Pure domain entities (no transport/db tags)
│   │       ├── model.go      # Data models & entity conversions
│   │       ├── store.go      # Persistence port & repository
│   │       ├── service.go    # Business rules, use cases, transactions
│   │       ├── handler.go    # HTTP / API / RPC handlers
│   │       ├── dto.go        # Request/response DTOs & validation (optional)
│   │       ├── policy.go     # Authorization / RBAC rules (optional)
│   │       ├── events.go     # Domain events, commands, queries (optional)
│   │       ├── module.go     # Route, job & provider registration
│   │       └── orders_test.go # Colocated unit tests
│   ├── middleware/           # App-specific middleware (optional)
│   ├── jobs/                 # Background workers, cron & listeners (optional)
│   ├── console/              # App-specific CLI/maintenance commands (optional)
│   ├── mail/                 # Mailable builders & notification payloads (optional)
│   └── errors/               # Domain error codes & problem mapping (optional)
│
├── api/                      # External API & protocol contracts (optional)
│   ├── openapi.yaml          # OpenAPI / REST specification
│   ├── proto/                # gRPC / Protobuf definitions
│   ├── graphql/              # GraphQL schemas
│   └── webhooks/             # Outgoing webhook payload schemas
│
├── database/                 # Schema evolution & sample data
│   ├── migrations/           # Ordered up/down SQL or Go migrations
│   ├── seeds/                # Repeatable seeders for local/demo data
│   └── factories/            # Test and seed data factories
│
├── routes/                   # Route composition (optional split)
│   ├── web.go                # Browser SSR routes
│   ├── api.go                # JSON / REST API routes
│   ├── webhook.go            # Incoming webhook routes
│   └── mcp.go                # MCP tool routes (optional)
│
├── views/                    # Server-rendered UI templates (.kiw)
│   ├── layouts/              # Shared HTML document shells
│   ├── pages/                # File-based & rendered pages
│   ├── components/           # Reusable scoped UI components
│   └── mail/                 # HTML/text email templates (optional)
│
├── resources/                # Uncompiled frontend sources (optional)
│   ├── ts/                   # TypeScript browser scripts (bundled to public/assets/)
│   ├── css/                  # Source stylesheets & design tokens
│   └── images/               # Source graphics, SVGs, icons
│
├── lang/                     # Localization catalogs (i18n)
│   ├── en/*.json
│   └── id/*.json
│
├── content/                  # Markdown docs & articles (optional)
│
├── public/                   # Compiled & raw static assets served verbatim
│   ├── favicon.svg
│   ├── robots.txt
│   ├── sitemap.xml
│   └── assets/               # Bundled/hashed JS, CSS, images, fonts
│
├── deploy/                   # Deployment & infrastructure definitions
│   ├── docker/               # Dockerfile, docker-compose.yml, proxy configs
│   ├── k8s/                  # Kubernetes manifests or charts (optional)
│   ├── systemd/              # Service unit files (optional)
│   └── infra/                # Declarative infrastructure blueprints
│
├── scripts/                  # Automation scripts (backup, restore, release)
│
├── docs/                     # Project documentation
│   ├── adr/                  # Architecture Decision Records
│   ├── api/                  # API integration guides
│   └── runbooks/             # Operations, deploy & recovery runbooks
│
├── tests/                    # Cross-module testing pyramid
│   ├── integration/          # DB, cache, queue & API integration tests
│   ├── e2e/                  # End-to-end user flow tests
│   ├── fixtures/             # Shared test data & golden files
│   └── load/                 # Load & performance test profiles (optional)
│
├── data/                     # Unified runtime state (git-ignored, /app/data in Docker)
│   ├── db/                   # Local SQLite databases
│   ├── media/                # Uploaded media files
│   ├── cache/                # Application file-based cache
│   ├── logs/                 # Runtime logs (*.log)
│   ├── backups/              # Local database/state snapshots
│   └── app/                  # Workspaces, certificates, runtime artifacts
│
└── .krewire/                 # Toolchain state & build artifacts (git-ignored)
    └── build/
        └── cache/            # Incremental build & dependency caches
```

For single-service apps, `Dockerfile` and `docker-compose.yml` may live at the repository root instead of `deploy/docker/`.

---

## 2. Directory Responsibilities

- **`cmd/`** — Thin executable entry points: load `app/config`, register `app/modules/*` and `app/providers`, mount `routes/`, and start the process.
- **`app/config/`** — Typed configuration using `pkg.krewire.com/go/config` (**struct defaults < YAML file < environment variables**). Keep `docker-compose.yml` limited to topology, ports, volumes, and secret injection.
- **`app/modules/<domain>/`** — Domain-first vertical slices bundling model, store, service, handler, DTOs, policy, events, wiring, and unit tests. Generate one with `krew make module orders`.
- **`api/`** — Machine-readable API and event contracts (`openapi.yaml`, `proto/`, `graphql/`, `webhooks/`).
- **`database/`** — Ordered up/down migrations (`migrations/`), repeatable seeders (`seeds/`), and test factories (`factories/`).
- **`views/` & `resources/`** — `.kiw` SSR templates live in `views/` (including `views/mail/`); uncompiled TypeScript/CSS sources live in `resources/` and compile into `public/assets/`.
- **`lang/`** — Translation JSON files grouped by locale (`lang/en/*.json`, `lang/id/*.json`).
- **`deploy/` & `scripts/`** — Container, proxy, scheduler, and IaC definitions under `deploy/`; repeatable backup, restore, and release scripts under `scripts/`.
- **`docs/`** — Architecture Decision Records (`adr/`), API guides (`api/`), and operational runbooks (`runbooks/`).
- **`tests/`** — Colocated unit tests sit beside source files; integration, E2E, fixtures, and load tests live under `tests/`.
- **`data/` vs `.krewire/build/cache/`** — `data/` (`/app/data`) stores runtime state only (`db/`, `media/`, `cache/`, `logs/`, `backups/`, `app/`). `.krewire/build/cache/` stores build caches only. Keep both git-ignored.

---

## 3. Minimal Workload Starters

### Static Site (`krew new my-site --site`)
```text
my-site/
├── go.mod
├── views/{layouts/Base.kiw,pages/index.kiw,components/}
└── public/assets/
```

### Documentation Book (`krew new my-docs --book`)
```text
my-docs/
├── go.mod
└── content/docs/{01-introduction.md,02-getting-started.md}
```

### Fullstack App (`krew new my-app`)
```text
my-app/
├── go.mod
├── .env.example
├── .gitignore
├── cmd/my-app/main.go
├── app/{config/config.go,modules/}
├── database/migrations/
├── routes/
├── views/{layouts/Base.kiw,pages/index.kiw,components/}
├── lang/
└── public/assets/
```

### CLI Tool (`krew new my-cli --cli`)
```text
my-cli/
├── go.mod
├── cmd/my-cli/main.go
└── app/{config/config.go,modules/}
```

---

## 4. Monorepo Layout (Multiple Applications)

When a repository hosts more than one application, separate each application under `apps/` instead of mixing them at the root:

```text
my-workspace/
├── go.work                   # Coordinates modules across apps/ and packages/ (no root go.mod)
├── krewire.yaml
├── .github/
├── .editorconfig
├── .gitattributes
├── .gitignore
├── apps/                     # Each app follows the single-app layout
│   ├── web/
│   │   ├── go.mod
│   │   ├── krewire.yaml
│   │   ├── cmd/web/main.go
│   │   ├── app/{config/*.go,modules/}
│   │   ├── routes/
│   │   ├── views/{layouts,pages,components}/
│   │   ├── public/
│   │   └── data/
│   └── api/
│       └── ...
├── packages/                 # Shared libraries (never import apps/)
│   └── shared/
│       └── go.mod
├── deploy/docker/
├── scripts/
├── docs/
└── tests/
```

Key rules:
- Each `apps/<name>/` is self-contained with its own manifest, configuration (`app/config/*.go`), views, assets, and runtime `data/`.
- Shared internal libraries live in `packages/<name>/`. Apps may import `packages/`, while `packages/` never import `apps/` and sibling apps communicate over APIs or events.
- Use `go.work` at the repository root with no root `go.mod`.

---

## 5. Customizing Paths

If you adopt Krewire inside an existing repository, override directory locations in `krewire.yaml`:

```yaml
project:
  name: "custom-app"
  dirs:
    views: "ui/views"
    public: "static"
    cmd: "entrypoints"
```
