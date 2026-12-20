package tasks

import (
	"context"

	"github.com/krewire/krewire"
	rvweb "pkg.krewire.com/go/web/server"
	"todo-app/web/pages"
)

// Module implements krewire.Module for the tasks vertical slice (ADR-009).
type Module struct {
	Store *Store
}

// NewModule wraps a Store into a krewire.Module.
func NewModule(store *Store) *Module {
	return &Module{Store: store}
}

func (m *Module) Name() string { return "tasks" }

func (m *Module) Register(_ *krewire.Application) error { return nil }

func (m *Module) Boot(_ context.Context, _ *krewire.Application) error { return nil }

func (m *Module) Shutdown(_ context.Context) error { return nil }

// RegisterRoutes mounts the tasks SSR page and form handlers on the web app.
func (m *Module) RegisterRoutes(a *rvweb.App) {
	pages.Register(a, m.Store.Board)
	a.Router().Post("/tasks", m.Store.CreateHandler)
	a.Router().Post("/tasks/{id}/toggle", m.Store.ToggleHandler)
	a.Router().Post("/tasks/{id}/delete", m.Store.DeleteHandler)
}
