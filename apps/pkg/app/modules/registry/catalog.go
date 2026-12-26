package registry

import "pkg.krewire.com/go/web/registry"

// DefaultPackages returns the polyglot package catalog served by pkg.krewire.com.
func DefaultPackages(domain string) []registry.Package {
	goRepo := "https://github.com/krewire/go"
	tsRepo := "https://github.com/krewire/ts"
	rsRepo := "https://github.com/krewire/rs"
	phpRepo := "https://github.com/krewire/php"
	pyRepo := "https://github.com/krewire/py"
	return []registry.Package{
		{Lang: "go", Name: "core", Version: "v0.5.0", ImportPath: domain + "/go/core", RepoURL: goRepo, Description: "Errors, model, lifecycle, env, log, plugin, and version contracts."},
		{Lang: "go", Name: "util", Version: "v0.5.0", ImportPath: domain + "/go/util", RepoURL: goRepo, Description: "IDs, money, pagination, and generic functional helpers."},
		{Lang: "go", Name: "config", Version: "v0.5.0", ImportPath: domain + "/go/config", RepoURL: goRepo, Description: "Typed YAML and environment configuration loader."},
		{Lang: "go", Name: "cache", Version: "v0.5.0", ImportPath: domain + "/go/cache", RepoURL: goRepo, Description: "Memory, file, Redis, and Memcached cache drivers."},
		{Lang: "go", Name: "security", Version: "v0.5.0", ImportPath: domain + "/go/security", RepoURL: goRepo, Description: "Auth, SSO/MFA/RBAC, crypto, HTTP guards, license, and validation."},
		{Lang: "go", Name: "data", Version: "v0.5.0", ImportPath: domain + "/go/data", RepoURL: goRepo, Description: "ORM, SQLite/Postgres/MySQL/MongoDB/Elasticsearch/Redis, media, and storage."},
		{Lang: "go", Name: "web", Version: "v0.5.0", ImportPath: domain + "/go/web", RepoURL: goRepo, Description: "Router, HTTP server, SSG, gateway, contracts, assets, i18n, markdown, registry."},
		{Lang: "go", Name: "ui", Version: "v0.5.0", ImportPath: domain + "/go/ui", RepoURL: goRepo, Description: ".kiw components, JIT CSS engine, node/dsl/form/panel/widget, TS transpiler."},
		{Lang: "go", Name: "tui", Version: "v0.5.0", ImportPath: domain + "/go/tui", RepoURL: goRepo, Description: "Terminal UI framework, full-screen engine, prompts, and ANSI utilities."},
		{Lang: "go", Name: "testing", Version: "v0.5.0", ImportPath: domain + "/go/testing", RepoURL: goRepo, Description: "BDD assertions, browser, gotest, HTTP, mutate, perturb, quarantine, synctime, UI."},
		{Lang: "go", Name: "app", Version: "v0.5.0", ImportPath: domain + "/go/app", RepoURL: goRepo, Description: "Platform-agnostic composite application runtime: AppPhase, container, config, kernel, runners, providers, plugins, events, data, view, term, worker."},
		{Lang: "go", Name: "ai", Version: "v0.5.0", ImportPath: domain + "/go/ai", RepoURL: goRepo, Description: "Core LLM interfaces, memory, persona, providers, SDLC workflow, and tools."},
		{Lang: "go", Name: "mcp", Version: "v0.5.0", ImportPath: domain + "/go/mcp", RepoURL: goRepo, Description: "Model Context Protocol server and client helpers."},
		{Lang: "go", Name: "async", Version: "v0.5.0", ImportPath: domain + "/go/async", RepoURL: goRepo, Description: "Bus, lock, worker, feature flags, process, queue, resilience, schedule, workflow."},
		{Lang: "go", Name: "messaging", Version: "v0.5.0", ImportPath: domain + "/go/messaging", RepoURL: goRepo, Description: "Broadcast, collab, event, mail, notification, SMS, and webhooks."},
		{Lang: "go", Name: "observability", Version: "v0.5.0", ImportPath: domain + "/go/observability", RepoURL: goRepo, Description: "Telemetry, structured log persistence, tracing, probes, and metrics."},
		{Lang: "go", Name: "runtime", Version: "v0.5.0", ImportPath: domain + "/go/runtime", RepoURL: goRepo, Description: "WASM/WASI multi-target compiler and workgraph."},
		{Lang: "go", Name: "infra", Version: "v0.5.0", ImportPath: domain + "/go/infra", RepoURL: goRepo, Description: "Declarative infrastructure contracts, plan/apply engine, store, and deploy targets."},
		{Lang: "npm", Name: "@krewire/core", Version: "0.1.0", RepoURL: tsRepo, Description: "Config, env, errors, and structured logging."},
		{Lang: "npm", Name: "@krewire/security", Version: "0.1.0", RepoURL: tsRepo, Description: "SafePath, SafeUrl, and schema validation."},
		{Lang: "npm", Name: "@krewire/web", Version: "0.1.0", RepoURL: tsRepo, Description: "Typed JSON HttpClient with SSRF protection."},
		{Lang: "npm", Name: "@krewire/ai", Version: "0.1.0", RepoURL: tsRepo, Description: "SSE event-stream parsing utilities."},
		{Lang: "npm", Name: "@krewire/mcp", Version: "0.1.0", RepoURL: tsRepo, Description: "JSON-RPC 2.0 MCP client."},
		{Lang: "npm", Name: "@krewire/ui", Version: "0.2.0", RepoURL: "https://github.com/krewire/ui", TarballURL: "https://" + domain + "/npm/@krewire/ui/-/ui-0.2.0.tgz", Description: "Standalone Krewire UI CSS tokens, components stylesheet, and CSP-safe reactive runtime."},
		{Lang: "npm", Name: "@krewire/tui", Version: "0.1.0", RepoURL: tsRepo, Description: "CLI/TUI router, interactive prompts, and ANSI utilities."},
		{Lang: "npm", Name: "@krewire/test", Version: "0.1.0", RepoURL: tsRepo, Description: "BDD test suite and assertions."},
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
