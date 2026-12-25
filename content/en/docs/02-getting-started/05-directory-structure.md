---
title: "Directory Structure"
description: "Uniform, domain-first project directory layout for applications built with Krewire."
date: "2026-12-26"
---

# Directory Structure

Every Krewire project uses one uniform, **domain-first** directory layout that scales from small prototypes to modular production applications.

---

## 1. Standard Project Layout

```text
my-app/
├── go.mod                # Go module definition
├── go.sum                # Dependency checksums
├── krewire.yaml          # Project metadata & workload configuration
├── .env.example          # Documented environment variable keys
├── .env                  # Local secret overrides (git-ignored)
├── .gitignore            # Ignores .env, .krewire/, data/
├── Dockerfile            # Container build definition
├── docker-compose.yml    # Topology, ports, volumes, and secret injection
│
├── cmd/                  # Thin executable entry points (wire & run)
│   └── my-app/
│       └── main.go
│
├── app/                  # Domain-first application code
│   ├── config/           # Typed configuration (pkg.krewire.com/go/config)
│   │   ├── config.go     # Defaults < YAML file < env overrides
│   │   └── config_test.go
│   ├── modules/          # Vertical domain slices
│   │   └── orders/       # Example feature module
│   │       ├── model.go  # Domain entities & data models
│   │       ├── store.go  # Persistence port & repository
│   │       ├── service.go # Business rules & use cases
│   │       ├── handler.go # HTTP / API / RPC handlers
│   │       ├── module.go  # Route & provider registration
│   │       └── orders_test.go
│   ├── middleware/       # App-specific middleware (optional)
│   └── jobs/             # Background workers & scheduled tasks (optional)
│
├── database/             # Schema evolution & sample data
│   ├── migrations/       # Ordered up/down SQL or Go migrations
│   ├── seeds/            # Seeders for local and demo data
│   └── factories/        # Test and seed factories
│
├── routes/               # Route composition (optional)
│   ├── web.go            # Browser SSR routes
│   ├── api.go            # JSON / REST API routes
│   └── mcp.go            # MCP tool routes (optional)
│
├── views/                # UI templates (.kiw)
│   ├── layouts/          # Shared HTML document shells
│   ├── pages/            # File-based & rendered pages
│   └── components/       # Reusable scoped UI components
│
├── lang/                 # Localization catalogs
│   ├── en/*.json
│   └── id/*.json
│
├── content/              # Markdown docs & articles (optional)
│
├── public/               # Static assets served verbatim
│   ├── favicon.svg
│   ├── robots.txt
│   └── assets/           # Client scripts, stylesheets, and images
│
├── data/                 # Unified runtime state (git-ignored, /app/data in Docker)
│   ├── db/               # Local SQLite databases
│   ├── media/            # Uploaded media files
│   ├── cache/            # Application file-based cache
│   ├── logs/             # Runtime logs (*.log)
│   └── app/              # Workspaces, certificates, runtime artifacts
│
├── docs/                 # Project documentation
├── tests/                # Cross-module integration & E2E tests (optional)
│
└── .krewire/             # Toolchain state & build artifacts (git-ignored)
    └── build/
        └── cache/        # Incremental build & dependency caches
```

---

## 2. Directory Responsibilities

### `cmd/` (Entry Points)
Keep `cmd/<app>/main.go` thin: load config from `app/config`, register modules from `app/modules/*`, mount routes, and start the server or CLI.

### `app/config/` (Typed Configuration)
Define typed configuration structs with `pkg.krewire.com/go/config`. Precedence is strict: **struct defaults < YAML file < environment variables**. Keep `docker-compose.yml` limited to topology, ports, volumes, and secret injection.

### `app/modules/<domain>/` (Domain-First Vertical Slices)
Group every feature's model, store, service, handler, module wiring, and tests inside one folder (`app/modules/orders/`, `app/modules/users/`, `app/modules/billing/`). Generate a new slice with:

```bash
krew make module orders
```

### `database/` (Migrations, Seeds, Factories)
- `database/migrations/`: ordered up/down SQL or Go migrations.
- `database/seeds/`: repeatable seeders for local setup and demos.
- `database/factories/`: test data builders.

### `views/` (Templates & UI)
- `views/layouts/`: shared outer HTML shells wrapping page content.
- `views/pages/`: file-based and rendered routes (e.g., `index.kiw` → `/`, `pricing.kiw` → `/pricing`).
- `views/components/`: reusable scoped `.kiw` components.

### `lang/` (Localization)
Store translation JSON files under `lang/<locale>/*.json` (for example, `lang/en/common.json` and `lang/id/common.json`).

### `public/` (Static Assets)
Served verbatim without preprocessing:
- `public/favicon.svg` → `/favicon.svg`
- `public/robots.txt` → `/robots.txt`
- `public/assets/*.css` and `*.js` are linked into pages automatically.

### `data/` vs `.krewire/build/cache/`
- **`data/`** (git-ignored, mounted at `/app/data` in Docker): runtime state only — `data/db/`, `data/media/`, `data/cache/`, `data/logs/*.log`, and `data/app/`.
- **`.krewire/build/cache/`** (git-ignored): build caches only — incremental static generation and compiler/workgraph caches. Never mix build caches into `data/cache/`.

---

## 3. Workload-Specific Layouts

Every workload starts from the same convention and includes only the folders it needs:

### Static Site (`krew new my-site --site`)
```text
my-site/
├── go.mod
├── views/
│   ├── layouts/Base.kiw
│   ├── pages/index.kiw
│   └── components/
└── public/assets/
```

### Documentation Book (`krew new my-docs --book`)
```text
my-docs/
├── go.mod
└── content/docs/
    ├── 01-introduction.md
    └── 02-getting-started.md
```

### Fullstack App (`krew new my-app`)
```text
my-app/
├── go.mod
├── cmd/my-app/main.go
├── app/
│   ├── config/config.go
│   └── modules/
├── database/migrations/
├── routes/
├── views/
│   ├── layouts/Base.kiw
│   ├── pages/index.kiw
│   └── components/
├── lang/
├── public/assets/
├── .env.example
└── .gitignore
```

### CLI Tool (`krew new my-cli --cli`)
```text
my-cli/
├── go.mod
├── cmd/my-cli/main.go
└── app/
    ├── config/config.go
    └── modules/
```

---

## 4. Customizing Paths

If you are adopting Krewire inside an existing repository, override directory paths in `krewire.yaml`:

```yaml
project:
  name: "custom-app"
  dirs:
    views: "ui/views"
    public: "static"
    cmd: "entrypoints"
```
