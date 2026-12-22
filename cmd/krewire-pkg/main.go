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
	rsRepo := "https://github.com/krewire/rs"
	phpRepo := "https://github.com/krewire/php"
	pyRepo := "https://github.com/krewire/py"
	return []registry.Package{
		{Lang: "go", Name: "core", Version: "v0.5.0", ImportPath: domain + "/go/core", RepoURL: goRepo, Description: "Errors, model, lifecycle, env, config, log, app, plugin, version."},
		{Lang: "go", Name: "security", Version: "v0.5.0", ImportPath: domain + "/go/security", RepoURL: goRepo, Description: "Auth, SSO/MFA/RBAC, crypto, HTTP guards, and validation."},
		{Lang: "go", Name: "data", Version: "v0.5.0", ImportPath: domain + "/go/data", RepoURL: goRepo, Description: "Cache, DB, ORM, SQLite/Postgres/MySQL/Redis, storage, search."},
		{Lang: "go", Name: "web", Version: "v0.5.0", ImportPath: domain + "/go/web", RepoURL: goRepo, Description: "Router, HTTP, SSG server, assets, i18n, markdown, registry."},
		{Lang: "go", Name: "ui", Version: "v0.5.0", ImportPath: domain + "/go/ui", RepoURL: goRepo, Description: ".kiw components, JIT CSS engine, node/dsl/form/panel/widget, TS transpiler."},
		{Lang: "go", Name: "tui", Version: "v0.5.0", ImportPath: domain + "/go/tui", RepoURL: goRepo, Description: "Terminal UI framework, prompts, and ANSI utilities."},
		{Lang: "go", Name: "testing", Version: "v0.5.0", ImportPath: domain + "/go/testing", RepoURL: goRepo, Description: "BDD assertions, browser, gotest, HTTP, mutate, perturb, quarantine, synctime, UI."},
		{Lang: "go", Name: "app", Version: "v0.5.0", ImportPath: domain + "/go/app", RepoURL: goRepo, Description: "Composite application runtime: container, config, HTTP, data, UI, TUI, testkit, worker."},
		{Lang: "go", Name: "devtools", Version: "v0.5.0", ImportPath: domain + "/go/devtools", RepoURL: goRepo, Description: "Conformance checks, project templates, and toolchain contracts."},
		{Lang: "go", Name: "ai", Version: "v0.5.0", ImportPath: domain + "/go/ai", RepoURL: goRepo, Description: "Agent, boost, memory, persona, providers, SDLC, tools."},
		{Lang: "go", Name: "mcp", Version: "v0.5.0", ImportPath: domain + "/go/mcp", RepoURL: goRepo, Description: "Model Context Protocol transport."},
		{Lang: "go", Name: "api", Version: "v0.5.0", ImportPath: domain + "/go/api", RepoURL: goRepo, Description: "Typed API contracts and commerce integrations."},
		{Lang: "go", Name: "async", Version: "v0.5.0", ImportPath: domain + "/go/async", RepoURL: goRepo, Description: "Feature flags, process, queue, resilience, schedule, workflow."},
		{Lang: "go", Name: "messaging", Version: "v0.5.0", ImportPath: domain + "/go/messaging", RepoURL: goRepo, Description: "Broadcast, collab, event, mail, notification, SMS."},
		{Lang: "go", Name: "observability", Version: "v0.5.0", ImportPath: domain + "/go/observability", RepoURL: goRepo, Description: "Telemetry, tracing, and metrics."},
		{Lang: "go", Name: "runtime", Version: "v0.5.0", ImportPath: domain + "/go/runtime", RepoURL: goRepo, Description: "WASM/WASI multi-target compiler and workgraph."},
		{Lang: "go", Name: "cloud", Version: "v0.5.0", ImportPath: domain + "/go/cloud", RepoURL: goRepo, Description: "Cloud API, control plane, and runtime helpers."},
		{Lang: "npm", Name: "@krewire/core", Version: "0.1.0", RepoURL: tsRepo, Description: "Config, env, errors, and structured logging."},
		{Lang: "npm", Name: "@krewire/security", Version: "0.1.0", RepoURL: tsRepo, Description: "SafePath, SafeUrl, and schema validation."},
		{Lang: "npm", Name: "@krewire/web", Version: "0.1.0", RepoURL: tsRepo, Description: "Typed JSON HttpClient with SSRF protection."},
		{Lang: "npm", Name: "@krewire/ai", Version: "0.1.0", RepoURL: tsRepo, Description: "SSE event-stream parsing utilities."},
		{Lang: "npm", Name: "@krewire/mcp", Version: "0.1.0", RepoURL: tsRepo, Description: "JSON-RPC 2.0 MCP client."},
		{Lang: "npm", Name: "@krewire/ui", Version: "0.1.0", RepoURL: tsRepo, Description: "UI primitives, design tokens, CSS helpers, and reactive runtime."},
		{Lang: "npm", Name: "@krewire/tui", Version: "0.1.0", RepoURL: tsRepo, Description: "CLI/TUI router, interactive prompts, and ANSI utilities."},
		{Lang: "npm", Name: "@krewire/test", Version: "0.1.0", RepoURL: tsRepo, Description: "Vitest/Pest-style BDD test suite and assertions."},
		{Lang: "npm", Name: "@krewire/app", Version: "0.1.0", RepoURL: tsRepo, Description: "Composite application runtime combining @krewire/core, ui, tui, and test."},
		{Lang: "rs", Name: "core/errors", Version: "0.1.0", RepoURL: rsRepo, Description: "Structured error types for Rust."},
		{Lang: "rs", Name: "core/env", Version: "0.1.0", RepoURL: rsRepo, Description: "Environment parsing and secret resolution for Rust."},
		{Lang: "rs", Name: "core/config", Version: "0.1.0", RepoURL: rsRepo, Description: "Recursive configuration secret expansion for Rust."},
		{Lang: "rs", Name: "core/log", Version: "0.1.0", RepoURL: rsRepo, Description: "Leveled structured JSON logger for Rust."},
		{Lang: "rs", Name: "security/http", Version: "0.1.0", RepoURL: rsRepo, Description: "Safe path and HTTP URL guards for Rust."},
		{Lang: "rs", Name: "security/validation", Version: "0.1.0", RepoURL: rsRepo, Description: "Field and range validation helpers for Rust."},
		{Lang: "rs", Name: "mcp", Version: "0.1.0", RepoURL: rsRepo, Description: "JSON-RPC 2.0 MCP message builders for Rust."},
		{Lang: "php", Name: "krewire/php", Version: "0.1.0", RepoURL: phpRepo, Description: "Zero-dependency PHP >= 8.2 core, security, web, and MCP libraries."},
		{Lang: "py", Name: "krewire", Version: "0.1.0", RepoURL: pyRepo, Description: "Zero-dependency Python >= 3.11 core, security, web, and MCP libraries."},
	}
}
