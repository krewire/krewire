// Package krewire provides the opinionated composite application framework
// built on top of Krewire Libraries (go.krewire.com/*).
//
// Unlike Krewire Libraries (which are unopinionated building blocks you call
// directly), Krewire Framework owns the application lifecycle, dependency
// container, middleware pipeline, and convention-over-configuration bootstrap.
package krewire

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"sync"
	"time"

	"go.krewire.com/core/env"
	"go.krewire.com/core/log"
	"go.krewire.com/security/http"
	"go.krewire.com/web/router"
)

// Config configures a Krewire Framework application.
type Config struct {
	Name        string
	Environment string
	Addr        string
	HealthPath  string
}

// Provider registers services, routes, or lifecycle hooks into the Application.
type Provider interface {
	Name() string
	Register(app *Application) error
}

// ProviderFunc adapts a function to a Provider.
type ProviderFunc struct {
	ProviderName string
	Fn           func(app *Application) error
}

func (p ProviderFunc) Name() string                    { return p.ProviderName }
func (p ProviderFunc) Register(app *Application) error { return p.Fn(app) }

// Application is the composite runtime container for a Krewire Framework app.
type Application struct {
	cfg       Config
	logger    *slog.Logger
	router    *router.Router
	providers []Provider
	services  map[string]any
	onStart   []func(context.Context) error
	onStop    []func(context.Context) error
	mu        sync.RWMutex
	booted    bool
}

// New creates an opinionated Krewire Framework Application with sensible defaults.
func New(cfg Config) *Application {
	if cfg.Name == "" {
		cfg.Name = "krewire-app"
	}
	if cfg.Environment == "" {
		cfg.Environment = "development"
	}
	if cfg.Addr == "" {
		cfg.Addr = ":8080"
	}
	if cfg.HealthPath == "" {
		cfg.HealthPath = "/healthz"
	}

	app := &Application{
		cfg:      cfg,
		logger:   log.Setup(env.Env(cfg.Environment), false),
		router:   router.New(),
		services: make(map[string]any),
	}

	// Default framework conventions: security headers + healthcheck endpoint.
	secMW := sec.SecurityHeaders()
	app.router.Use(func(next http.Handler) http.Handler { return secMW(next) })
	app.router.Get(cfg.HealthPath, func(w http.ResponseWriter, _ *http.Request, _ router.Params) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"status": "ok",
			"app":    app.cfg.Name,
			"env":    app.cfg.Environment,
		})
	})

	return app
}

// Use registers one or more service Providers into the application container.
func (a *Application) Use(providers ...Provider) *Application {
	a.providers = append(a.providers, providers...)
	return a
}

// Bind stores a named service instance in the framework DI container.
func (a *Application) Bind(key string, instance any) {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.services[key] = instance
}

// Resolve retrieves a named service instance from the framework DI container.
func (a *Application) Resolve(key string) (any, bool) {
	a.mu.RLock()
	defer a.mu.RUnlock()
	v, ok := a.services[key]
	return v, ok
}

// Route registers HTTP routes using the underlying Krewire router.
func (a *Application) Route(fn func(r *router.Router)) *Application {
	if fn != nil {
		fn(a.router)
	}
	return a
}

// OnStart registers a lifecycle hook executed during Boot/Run.
func (a *Application) OnStart(fn func(context.Context) error) *Application {
	a.onStart = append(a.onStart, fn)
	return a
}

// OnStop registers a graceful shutdown hook.
func (a *Application) OnStop(fn func(context.Context) error) *Application {
	a.onStop = append(a.onStop, fn)
	return a
}

// Boot initializes all registered providers and start hooks once.
func (a *Application) Boot(ctx context.Context) error {
	if a.booted {
		return nil
	}
	for _, p := range a.providers {
		if err := p.Register(a); err != nil {
			return err
		}
	}
	for _, fn := range a.onStart {
		if err := fn(ctx); err != nil {
			return err
		}
	}
	a.booted = true
	return nil
}

// Shutdown runs all registered stop hooks.
func (a *Application) Shutdown(ctx context.Context) error {
	for i := len(a.onStop) - 1; i >= 0; i-- {
		if err := a.onStop[i](ctx); err != nil {
			return err
		}
	}
	return nil
}

// ServeHTTP implements http.Handler.
func (a *Application) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	a.router.ServeHTTP(w, r)
}

// Run boots the application and serves HTTP until ctx is canceled.
func (a *Application) Run(ctx context.Context) error {
	if err := a.Boot(ctx); err != nil {
		return err
	}
	srv := &http.Server{
		Addr:              a.cfg.Addr,
		Handler:           a,
		ReadHeaderTimeout: 5 * time.Second,
	}
	errCh := make(chan error, 1)
	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			errCh <- err
		}
		close(errCh)
	}()

	select {
	case <-ctx.Done():
		shutCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutCtx)
		return a.Shutdown(shutCtx)
	case err := <-errCh:
		return err
	}
}
