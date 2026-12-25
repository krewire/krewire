---
title: "Directory Structure"
description: "Anatomy and conventions of Krewire project directory layouts across all workload variants."
date: "2026-12-22"
---

# Directory Structure

Krewire establishes predictable, standardized project structures designed to scale gracefully from single-file prototypes into enterprise modular monoliths.

---

## 1. Standard Project Anatomy

Below is the standard, unified file layout of a comprehensive Krewire project:

```text
my-project/
├── go.mod                # Go module definition
├── go.sum                # Dependency checksums
│
├── views/                # UI templates (.kiw)
│   ├── pages/            # File-based routes (.kiw)
│   │   ├── index.kiw     # Serves "/"
│   │   ├── about.kiw     # Serves "/about"
│   │   └── 404.kiw       # Custom error page
│   ├── layouts/          # Shared page wrappers (.kiw)
│   │   ├── Base.kiw      # Default HTML document layout
│   │   └── Landing.kiw   # Full-bleed landing page layout
│   └── components/       # Reusable scoped UI components (.kiw)
│       ├── Header.kiw    # Navigation bar
│       ├── Footer.kiw    # Footer section
│       └── CodeBlock.kiw # Syntax highlighter component
│
├── content/              # Documentation manuscripts & books (book)
│   ├── 01-overview/      # Chapter 1 directory
│   │   ├── index.md      # Chapter landing page
│   │   └── 01-arch.md    # Subchapter 1.1
│   └── 02-guides/        # Chapter 2 directory
│
├── public/               # Raw static assets served directly
│   ├── favicon.svg       # Browser favicon
│   ├── robots.txt        # Web crawler configuration
│   ├── sitemap.xml       # Search engine index
│   └── assets/           # Client scripts, stylesheets, and images
│
├── cmd/                  # Executable Go entry points
│   └── my-service/
│       └── main.go       # Service entry point
│
├── internal/             # Private application logic (enforced by Go compiler)
│   ├── domain/           # Core business entities & models
│   ├── handler/          # HTTP & RPC request handlers
│   └── service/          # Domain services & business rules
│
└── .krewire/             # Toolchain state & build artifacts (git-ignored)
    ├── build/            # Default compilation output
    └── .krw-build-manifest
```

---

## 2. Directory Roles & Responsibilities

### `views/pages/` (File-Based Routing)
Files in `views/pages/` map directly to public URL routes:

- `views/pages/index.kiw` → `https://example.com/`
- `views/pages/pricing.kiw` → `https://example.com/pricing`
- `views/pages/blog/first-post.kiw` → `https://example.com/blog/first-post`

Each `.kiw` page file encapsulates its YAML frontmatter, HTML template markup, and scoped `<style>` block.

---

### `views/layouts/` (Document Shells)
Layouts provide the outer HTML shell (`<!doctype html>`, `<head>`, `<nav>`, `<footer>`) wrapping page content via `{{.Content}}`. Pages declare their desired layout in frontmatter:

```yaml
---
title: "Dashboard"
layout: AppLayout
---
```

To customize the navigation chrome of a documentation book, see [**Documentation Book (`book`) →**](/workloads/book#customizing-layout).

---

### `views/components/` (Reusable Scoped Blocks)
Components are standalone `.kiw` files composed with either the JSX-like `<ComponentName />` syntax or the compatible `{{component "Name" .}}` template helper. Styles inside components are scoped automatically at compile time with zero CSS collisions.

---

### `content/` (Manuscript Engine)
Stores Markdown documentation manuscripts compiled by `book`. Numeric prefixes (`01-`, `02-`) dictate chapter and subchapter reading order in the generated navigation sidebar.

---

### `public/` (Uncompiled Static Assets)
Files inside `public/` are served verbatim without preprocessing:

- `public/favicon.svg` is served at `/favicon.svg`.
- `public/robots.txt` is served at `/robots.txt`.
- `public/assets/` contains client scripts and CSS stylesheets. Files ending
  in `.css` or `.js` are linked into every page automatically — no `<link>`
  or `<script>` tag in the layout is required.

---

### `cmd/` & `internal/` (Go Application Core)
- **`cmd/<name>/main.go`:** Main entry points for fullstack monoliths (`app`), CLI utilities (`cli`), or background workers (`worker`).
- **`internal/`:** Go compiler-enforced private packages. Code inside `internal/` cannot be imported by external modules, preserving clean architectural encapsulation.

---

### `.krewire/` (Build Artifacts)
Created automatically by `krew dev` and `krew build`:

- **`.krewire/build/`:** Houses the compiled production output ready for static hosting or Docker image packaging.
- **`.krewire/build/cache/`:** Stores build caches (incremental SSG dependency graph and task/workgraph caches).
- Application runtime state — including file-based application cache (`data/cache/`), logs (`data/logs/*.log`), media (`data/media/`), and local SQLite databases (`data/db/`) — lives under `data/`.
- Both `.krewire/` and `data/` should always be added to your `.gitignore`.

---

## 3. Workload-Specific Layouts

When scaffolding a new project via `krew new <project> [flags]`, `krew` equips the directory structure tailored to that workload:

### 1. Static Site (`krew new my-site --site`)
```text
my-site/
├── go.mod
├── views/
│   ├── pages/
│   │   └── index.kiw
│   ├── layouts/
│   │   └── Base.kiw
│   └── components/
└── public/
    └── assets/
```

### 2. Documentation Book (`krew new my-docs --book`)
```text
my-docs/
├── go.mod
└── content/
    └── docs/
        ├── 01-introduction.md
        └── 02-getting-started.md
```

### 3. Fullstack Monolith (`krew new my-app --app`)
```text
my-app/
├── go.mod
├── cmd/
│   └── my-app/
│       └── main.go
├── internal/
│   ├── app/
│   ├── config/
│   └── http/
├── views/
│   ├── layouts/
│   │   └── Base.kiw
│   ├── pages/
│   │   └── index.kiw
│   └── components/
├── public/
│   └── assets/
│       ├── krewire.css
│       └── krewire.js
├── README.md
├── .gitignore
├── .env.example
└── .env
```

### 4. Terminal CLI (`krew new my-cli --cli`)
```text
my-cli/
├── go.mod
├── cmd/
│   └── my-cli/
│       └── main.go
└── internal/
    └── commands/
```

---

## 4. Customizing Directory Locations

If you are incorporating Krewire into an established repository with non-standard folder conventions, override them via directory conventions or CLI flags:

```yaml
project:
  name: "custom-app"
  dirs:
    web: "src/web"
    public: "static"
    internal: "pkg"
    cmd: "entrypoints"
```

The `krew` compiler resolves all paths against these mappings automatically.

---

## Summary

With the installation, configuration, and directory layout understood, you are equipped to build robust applications across any Krewire workload.

Proceed to [**2.6 Agentic Development →**](/getting-started/agentic-development) to equip your projects with autonomous AI coding agents.
