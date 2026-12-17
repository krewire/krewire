package krewire

import (
	"context"

	"github.com/krewire/krewire/infra"
	fwtui "github.com/krewire/krewire/tui"
	"github.com/krewire/krewire/worker"
	tuicore "go.krewire.com/tui/core"
)

// AddWorker registers a supervised background worker on the application.
// Workers start automatically during Boot/Run and drain gracefully during Shutdown.
func (a *Application) AddWorker(name string, fn worker.TaskFunc) *Application {
	a.workers.Add(name, fn)
	return a
}

// Proxy mounts a reverse-proxy gateway capability under prefix targeting targetURL.
func (a *Application) Proxy(prefix, targetURL string) error {
	return a.kernel.Proxy(prefix, targetURL)
}

// Infra returns the composable infrastructure resource registry.
func (a *Application) Infra() *infra.Registry {
	return a.infraReg
}

// DeclareInfra registers an infrastructure resource and optional readiness probe.
func (a *Application) DeclareInfra(res infra.Resource, check func(context.Context) error) *Application {
	a.infraReg.Declare(res)
	if check != nil {
		infra.AddReadinessCheck(a.kernel.Health, res.Name, check)
	}
	return a
}

// NewCLI constructs a composable Krewire TUI CLI application.
func (a *Application) NewCLI(summary string) *tuicore.App {
	return fwtui.NewCLI(a.cfg.Name, "0.1.0", summary)
}

// RunCLI executes a Krewire TUI CLI application with args and returns its exit code.
func (a *Application) RunCLI(cliApp *tuicore.App, args []string) int {
	return fwtui.RunCLI(cliApp, args)
}
