// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503).
package main

import (
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"pkg.krewire.com/go/web/registry"
)

func main() {
	addr := strings.TrimSpace(os.Getenv("KREWIRE_PKG_ADDR"))
	if addr == "" {
		addr = ":8095"
	}
	domain := strings.TrimSpace(os.Getenv("KREWIRE_PKG_DOMAIN"))
	if domain == "" {
		domain = registry.DefaultDomain
	}

	srv := registry.NewServer(registry.Config{
		Domain: domain,
	})

	httpSrv := &http.Server{
		Addr:              addr,
		Handler:           srv,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	slog.Info("starting krewire-pkg registry", "addr", addr, "domain", domain)
	if err := httpSrv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("krewire-pkg stopped", "err", err)
		os.Exit(1)
	}
}
