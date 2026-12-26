---
title: "Fullstack Monolith (app)"
description: "Architecture and implementation guide for the app workload: Go net/http foundation, embedded assets, SSR templating, dependency injection, and production operations."
date: "2026-10-31"
---

# Fullstack Monolith (`app`)

The **`app`** workload is Krewire's foundation for building production web monoliths. It compiles the entire web surface—HTTP routing, server-rendered views (SSR), embedded static assets, typed dependency injection, configuration, and JSON API endpoints—into a **single, self-contained Go binary**.

Built on standard Go primitives (`net/http`, `embed.FS`, `context`, `slog`), the `app` workload requires no external web servers like Nginx or Node.js runtimes for local development or basic deployment.

---

## Architectural Characteristics

1. **Zero Runtime Dependencies:** Everything needed to run the application is compiled into a single static executable.
2. **Standard Library First:** The routing, middleware, and handler interfaces integrate directly with Go's `net/http` ecosystem.
3. **Embedded Static Assets:** CSS, JavaScript, and templates are compiled into the binary using Go's `embed` package, preventing missing-asset errors in production.
4. **Deterministic Dependency Assembly:** Leverages `app` for typed dependency injection, provider registration (`Register` and `Boot`), and observable lifecycles.
5. **Clean Domain Boundaries:** Built around modular monolith patterns, separating configuration, HTTP handlers, SSR presentation, and domain logic.

---

## Scaffolding an `app` Project

Use the `krew new` command (which equips the `app` variant by default or via `--app`), or equip an existing folder with `krew init --app`:

```bash
krew new storefront --app
cd storefront
```

The resulting directory tree follows Krewire's canonical modular monolith structure:

```text
storefront/
├── go.mod                  # Go module definition
├── krewire.yaml            # Project metadata & workload configuration
├── cmd/
│   └── storefront/
│       └── main.go         # Thin application entry point (wire & run only)
├── app/
│   ├── config/
│   │   └── config.go       # Typed configuration (defaults < YAML < env)
│   └── modules/
│       └── home/           # Vertical domain slices (entity, model, dto, repository, service, handler, module)
│           ├── entity.go
│           ├── model.go
│           ├── dto.go
│           ├── repository.go
│           ├── service.go
│           ├── handler.go
│           └── module.go
├── routes/
│   ├── web.go              # SSR page routes
│   └── api.go              # JSON / REST API routes
├── views/
│   ├── layouts/
│   │   └── Base.kiw        # Shared HTML document shell
│   ├── pages/
│   │   └── index.kiw       # File-based & rendered pages
│   └── components/
│       └── Hero.kiw        # Reusable .kiw UI components
├── resources/              # Source TS/CSS/images compiled to public/assets/
├── public/                 # Served static files
├── data/                   # Runtime state (db, media, cache, logs — gitignored)
├── README.md               # Project documentation
├── .gitignore              # Git exclusion rules
├── .env.example            # Environment variable template
└── .env                    # Local runtime environment file (gitignored)
```

---

## Application Entry Point (`cmd/storefront/main.go`)

In Krewire's domain-first architecture, `cmd/storefront/main.go` remains an intentionally thin entry point that loads typed configuration, instantiates the application container, and initiates the HTTP runner:

```go
// Thin entry point: load config, build app, run.
package main

import (
	"fmt"
	"os"

	"storefront/app/config"
	"storefront/app/modules/home"
)

// Signature is the ecosystem watermark embedded into the binary at compile time via -ldflags.
var Signature = "build with krewire"

func main() {
	meta, err := config.LoadMetadata("config.yaml")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	a, err := app.New(meta)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := a.Run(meta.Addr()); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
```

---

## Core Components & Architecture

### 1. Composition Root (`app/modules/<domain>/module.go`)

The composition root wires all subsystem providers (`configProvider`, `webProvider`, `http.Provider`) through `app`:

```go
package app

import (
	"io/fs"

	rvapp "pkg.krewire.com/go/app"
	rvweb "pkg.krewire.com/go/web"
	"storefront/assets"
	"storefront/internal/config"
	"storefront/internal/http"
	"storefront/web/components"
	"storefront/web/layouts"
	"storefront/web/pages"
	"storefront/web/theme"
)

// New assembles the full application and returns the ready *web.App
func New(meta *config.Metadata) (*rvweb.App, error) {
	container, err := rvapp.NewApp(
		&configProvider{meta: meta},
		&webProvider{},
		&http.Provider{},
	).Build()
	if err != nil {
		return nil, err
	}
	return rvapp.Resolve[*rvweb.App](container)
}
```

### 2. HTTP Routing & API Handlers (`app/modules/<domain>/handler.go`)

HTTP API handlers bind input payloads, perform validation with `validation`, and mount onto the application router:

```go
package http

import (
	"net/http"

	rvapp "pkg.krewire.com/go/app"
	rvweb "pkg.krewire.com/go/web"
)

type Handler struct{}

func (h *Handler) Status(w http.ResponseWriter, _ *http.Request, _ rvweb.Params) {
	rvweb.JSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"version": "0.1.0",
	})
}

type Provider struct{}

func (p *Provider) Register(c *rvapp.Container) error {
	return rvapp.Singleton[*Handler](c, func() *Handler { return &Handler{} })
}

func (p *Provider) Boot(c *rvapp.Container) error {
	a, err := rvapp.Resolve[*rvweb.App](c)
	if err != nil {
		return err
	}
	h, err := rvapp.Resolve[*Handler](c)
	if err != nil {
		return err
	}
	a.Router().Get("/api/status", h.Status)
	return nil
}
```

### 3. Server-Side Rendering (`views/pages/` & `routes/web.go`)

Pages are registered with declarative `web.PageSpec` configurations supporting static data or dynamic per-request resolvers:

```go
package pages

import (
	"net/http"
	"time"

	"pkg.krewire.com/go/web"
)

func Register(a *web.App) {
	a.Page(web.PageSpec{
		Path:   "/",
		Title:  "Storefront",
		Layout: "Shell",
		Root:   "Hero",
		Data: map[string]any{
			"badge":    "v0.1.0",
			"title":    "Welcome to Storefront",
			"subtitle": "SSR, JSON API, and embedded assets from one Go binary.",
		},
		EmitProps: true,
		Scripts:   []string{"/static/app.js"},
	})

	a.Page(web.PageSpec{
		Path:   "/greet",
		Title:  "Greet",
		Layout: "Shell",
		Root:   "Hero",
		DataFunc: func(r *http.Request) (any, error) {
			name := r.URL.Query().Get("name")
			if name == "" {
				name = "world"
			}
			return map[string]any{
				"badge":    time.Now().Format("15:04:05"),
				"title":    "Hello, " + name,
				"subtitle": "This page is rendered per request.",
			}, nil
		},
	})
}
```

---

## Configuration (zero-configuration conventions)

Configure server ports, project metadata, and optional client WebAssembly targets via directory conventions or CLI flags:

```yaml
project:
  name: "storefront"
  version: "0.1.0"

dev:
  port: 8080

build:
  output: ".krewire/build"
```

The runtime address can also be customized via the `APP_ADDR` environment variable or `--addr` CLI flag (e.g. `krew run --addr :3000`).

---

## Development & Operations

### Local Development (`krew dev` or `krew run`)

Start the application with live-recompilation on file changes:

```bash
krew dev
```

Or run the application directly:

```bash
krew run
```

### Running Tests (`krew test`)

Execute package and integration tests:

```bash
krew test ./...
```

### Building for Production (`krew build`)

Compile the production binary:

```bash
krew build
```

The compiled binary will be placed at `.krewire/build/bin/storefront` (or cross-compiled for any platform using standard Go env variables like `GOOS=linux GOARCH=amd64`).
