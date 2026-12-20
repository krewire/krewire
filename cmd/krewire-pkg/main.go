// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503)
// alongside the static Krewire UI frontend built by `krew build` (pkg-site/).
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
		addr = ":8096"
	}
	domain := strings.TrimSpace(os.Getenv("KREWIRE_PKG_DOMAIN"))
	if domain == "" {
		domain = registry.DefaultDomain
	}
	staticDir := strings.TrimSpace(os.Getenv("KREWIRE_PKG_STATIC_DIR"))
	if staticDir == "" {
		staticDir = "/srv/pkg-site"
	}

	regHandler := registry.NewServer(registry.Config{
		Domain:   domain,
		Packages: defaultPackages(domain),
	})
	fileServer := http.FileServer(http.Dir(staticDir))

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
		Addr:              addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	slog.Info("starting krewire-pkg registry", "addr", addr, "domain", domain, "static_dir", staticDir)
	if err := httpSrv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("krewire-pkg stopped", "err", err)
		os.Exit(1)
	}
}

func defaultPackages(domain string) []registry.Package {
	goRepo := "https://github.com/krewire/go"
	tsRepo := "https://github.com/krewire/ts"
	return []registry.Package{
		{Lang: "go", Name: "core/errors", Version: "v0.1.0", ImportPath: domain + "/go/core/errors", RepoURL: goRepo, Description: "Structured errors and exit codes."},
		{Lang: "go", Name: "core/model", Version: "v0.1.0", ImportPath: domain + "/go/core/model", RepoURL: goRepo, Description: "Shared domain contracts (stdlib + errors only)."},
		{Lang: "go", Name: "core/env", Version: "v0.1.0", ImportPath: domain + "/go/core/env", RepoURL: goRepo, Description: "Environment variable parsing and secret resolution."},
		{Lang: "go", Name: "core/config", Version: "v0.1.0", ImportPath: domain + "/go/core/config", RepoURL: goRepo, Description: "Typed configuration loader."},
		{Lang: "go", Name: "core/log", Version: "v0.1.0", ImportPath: domain + "/go/core/log", RepoURL: goRepo, Description: "Structured logging helpers."},
		{Lang: "go", Name: "security/auth", Version: "v0.1.0", ImportPath: domain + "/go/security/auth", RepoURL: goRepo, Description: "Unified identity, SSO, MFA, RBAC, and webauth."},
		{Lang: "go", Name: "security/http", Version: "v0.1.0", ImportPath: domain + "/go/security/http", RepoURL: goRepo, Description: "SafePath, SafeHTTPClient, CSRF, and CORS guards."},
		{Lang: "go", Name: "data/orm", Version: "v0.1.0", ImportPath: domain + "/go/data/orm", RepoURL: goRepo, Description: "Portable ORM and driver adapters."},
		{Lang: "go", Name: "web/router", Version: "v0.1.0", ImportPath: domain + "/go/web/router", RepoURL: goRepo, Description: "Fast HTTP router with middleware composition."},
		{Lang: "go", Name: "web/registry", Version: "v0.1.0", ImportPath: domain + "/go/web/registry", RepoURL: goRepo, Description: "Unified polyglot package registry server."},
		{Lang: "go", Name: "ui/styles", Version: "v0.1.0", ImportPath: domain + "/go/ui/styles", RepoURL: goRepo, Description: "Prefix-free @layer CSS engine with Tailwind compat."},
		{Lang: "go", Name: "ui/components", Version: "v0.1.0", ImportPath: domain + "/go/ui/components", RepoURL: goRepo, Description: "101 accessible universal .kiw UI components."},
		{Lang: "go", Name: "ui/ts", Version: "v0.1.0", ImportPath: domain + "/go/ui/ts", RepoURL: goRepo, Description: "Pure-Go TypeScript transpiler and runtime behaviors."},
		{Lang: "go", Name: "tui/core", Version: "v0.1.0", ImportPath: domain + "/go/tui/core", RepoURL: goRepo, Description: "Terminal UI app framework and command runner."},
		{Lang: "go", Name: "runtime/wasm", Version: "v0.1.0", ImportPath: domain + "/go/runtime/wasm", RepoURL: goRepo, Description: "WASM runtime and multi-target Go/TinyGo compiler."},
		{Lang: "npm", Name: "@krewire/core", Version: "0.1.0", RepoURL: tsRepo, Description: "Zero-dependency TypeScript core utilities."},
		{Lang: "npm", Name: "@krewire/ui-runtime", Version: "0.1.0", RepoURL: tsRepo, Description: "Interactive visual physics and DOM runtime."},
		{Lang: "rs", Name: "krewire-core", Version: "0.1.0", RepoURL: "https://github.com/krewire/rs", Description: "Core Rust libraries for Krewire."},
		{Lang: "php", Name: "krewire/core", Version: "0.1.0", RepoURL: "https://github.com/krewire/php", Description: "Core PHP libraries for Krewire."},
		{Lang: "py", Name: "krewire-core", Version: "0.1.0", RepoURL: "https://github.com/krewire/py", Description: "Core Python libraries for Krewire."},
	}
}
