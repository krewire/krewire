---
title: "Building Applications with Krewire Framework"
description: "Complete guide to building modular, zero-lock-in Go applications using Krewire Framework, krewire.Module, ORM, and .kiw UI."
date: "2026-12-18"
---

# Building Applications with Krewire Framework

**Krewire Framework** (`github.com/krewire/krewire`) is the composite application framework of the Krewire ecosystem. It composes Krewire Libraries (`pkg.krewire.com/go/*`), `.kiw` UI, TUI, and BDD testing into a single cohesive application lifecycle with zero vendor lock-in.

---

## 1. Create a New Application

Scaffold a new project and generate your first domain vertical slice using `krew`:

```bash
krew new myapp
cd myapp
krew make module orders
```

Your application follows the **Pragmatic Modular Monolith** layout:

```text
myapp/
├── main.go                  # Minimal entrypoint: boot and run Krewire Framework
├── config/                  # Typed runtime configuration
├── app/
│   ├── app.go               # Module registration and shared middleware
│   └── modules/
│       └── orders/          # Cohesive domain vertical slice (krewire.Module)
│           ├── module.go
│           ├── model.go
│           ├── store.go
│           ├── service.go
│           ├── handler.go
│           └── orders_test.go
├── database/
│   └── migrations/          # SQL / ORM schema migrations
└── web/                     # .kiw layouts, pages, components, and public assets
```

---

## 2. Implement a `krewire.Module`

Every feature under `app/modules/<feature>/` implements `krewire.Module` (`Name`, `Register`, `Boot`, `Shutdown`). Keep business logic in `Service` depending on a `Store` interface so database or external drivers can be swapped at any time:

```go
package orders

import (
	"context"

	"github.com/krewire/krewire"
)

type Module struct {
	service *Service
	handler *Handler
}

func NewModule() *Module {
	st := NewMemoryStore()
	svc := NewService(st)
	return &Module{
		service: svc,
		handler: NewHandler(svc),
	}
}

func (m *Module) Name() string { return "orders" }

func (m *Module) Register(app *krewire.Application) error {
	m.handler.RegisterRoutes(app)
	return nil
}

func (m *Module) Boot(_ context.Context, _ *krewire.Application) error { return nil }
func (m *Module) Shutdown(_ context.Context) error                    { return nil }
```

---

## 3. Wire the Application Composition Root

In `app/app.go` (and `main.go`), initialize `krewire.New`, register feature modules, boot, and run with graceful shutdown:

```go
package main

import (
	"context"
	"log"
	"os/signal"
	"syscall"

	"github.com/krewire/krewire"
	"myapp/app/modules/orders"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	fw := krewire.New(krewire.Config{
		Name: "myapp",
		Addr: ":8080",
	})

	fw.RegisterModule(orders.NewModule())
	if err := fw.Boot(ctx); err != nil {
		log.Fatal(err)
	}
	if err := fw.Run(ctx); err != nil {
		log.Fatal(err)
	}
}
```

---

## 4. Add Persistence and `.kiw` UI

When you are ready for persistent storage or server-rendered views:

1. **Database (`pkg.krewire.com/go/data/orm` + `pkg.krewire.com/go/data/sqlite`)**: Open an isolated SQLite or Postgres connection via `sqlite.Open("/data/app.db")` and inject the `*orm.DB` into your module's `Store`.
2. **Views (`web/layouts/` & `web/pages/`)**: Author `.kiw` templates and render them from your module handlers via `pkg.krewire.com/go/ui/kiw` and `pkg.krewire.com/go/ui/styles`.

---

## 5. Test and Build for Production

Run the standard Krewire quality gates from your project root:

```bash
gofmt -l .
go vet ./...
krew test
CGO_ENABLED=0 go build -o bin/myapp .
```

The resulting binary is a single CGO-free static executable ready for bare metal, Docker, or [Krewire Cloud](https://cloud.krewire.com).
