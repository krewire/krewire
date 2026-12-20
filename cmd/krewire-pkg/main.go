// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503).
package main

import (
	_ "embed"
	"io/fs"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"pkg.krewire.com/go/ui/core"
	"pkg.krewire.com/go/ui/kiw"
	"pkg.krewire.com/go/ui/styles"
	"pkg.krewire.com/go/web/registry"
)

//go:embed index.kiw
var indexKiw string

//go:embed favicon.svg
var faviconSVG []byte

func main() {
	addr := strings.TrimSpace(os.Getenv("KREWIRE_PKG_ADDR"))
	if addr == "" {
		addr = ":8096"
	}
	domain := strings.TrimSpace(os.Getenv("KREWIRE_PKG_DOMAIN"))
	if domain == "" {
		domain = registry.DefaultDomain
	}

	utilCSS := styles.CompileClasses([]string{
		"min-h-screen", "flex", "flex-col", "flex-1", "flex-wrap",
		"items-center", "justify-between", "gap-2", "gap-3", "gap-4", "gap-10",
		"w-full", "max-w-[1920px]", "mx-auto",
		"px-4", "sm:px-6", "lg:px-8", "py-4", "py-6", "py-10", "pb-3", "p-2", "p-5",
		"grid", "grid-cols-1", "sm:grid-cols-2", "md:grid-cols-3", "lg:grid-cols-4", "xl:grid-cols-5", "2xl:grid-cols-6",
		"border", "border-b", "border-t", "rounded", "overflow-x-auto",
		"text-xs", "text-sm", "text-base", "text-lg", "text-2xl", "text-4xl", "text-center",
		"font-bold", "font-semibold", "font-mono", "tracking-tight", "break-all",
	}, styles.WithPrefix(""))

	componentCSS := loadComponentStyles("Badge.kiw", "Card.kiw", "Terminal.kiw")

	srv := registry.NewServer(registry.Config{
		Domain:        domain,
		StylesCSS:     styles.CSS + "\n" + componentCSS + "\n" + utilCSS,
		IndexTemplate: indexKiw,
		FaviconSVG:    faviconSVG,
		Packages:      defaultPackages(domain),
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

func loadComponentStyles(names ...string) string {
	var b strings.Builder
	for _, name := range names {
		raw, err := fs.ReadFile(ui.ComponentsFS, name)
		if err != nil {
			continue
		}
		mod, err := kiw.ParseKiw(string(raw))
		if err != nil {
			continue
		}
		for _, s := range mod.Styles {
			b.WriteString(s)
			b.WriteByte('\n')
		}
	}
	return b.String()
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
