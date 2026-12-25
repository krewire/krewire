// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503)
// alongside the static package registry frontend built from pkg-site/.
package main

import (
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	pkgreg "github.com/krewire/krewire/apps/pkg/app/modules/registry"
	"pkg.krewire.com/go/web/registry"
)

func main() {
	cfg, err := pkgcfg.FromEnv()
	if err != nil {
		slog.Error("krewire-pkg config load failed", "err", err)
		os.Exit(1)
	}

	regHandler := registry.NewServer(registry.Config{
		Domain:   cfg.Domain,
		Packages: pkgreg.DefaultPackages(cfg.Domain),
	})
	fileServer := http.FileServer(http.Dir(cfg.StaticDir))

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := r.URL.Path
		switch {
		case p == "/healthz",
			p == "/v1/index.json",
			strings.HasPrefix(p, "/go/"),
			strings.HasPrefix(p, "/npm/"),
			p == "/rs/index/config.json",
			p == "/php/packages.json",
			p == "/py/simple",
			strings.HasPrefix(p, "/py/simple/"):
			regHandler.ServeHTTP(w, r)
		default:
			fileServer.ServeHTTP(w, r)
		}
	})

	httpSrv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	slog.Info("starting krewire-pkg registry", "addr", cfg.Addr, "domain", cfg.Domain, "static_dir", cfg.StaticDir)
	if err := httpSrv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("krewire-pkg stopped", "err", err)
		os.Exit(1)
	}
}
