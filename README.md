# Krewire Framework (`github.com/krewire/krewire`)

> **Production-ready, modular composite application framework built on Krewire Libraries, UI, TUI, and Testing — flexible and zero vendor lock-in.**

Krewire Framework composes existing ecosystem libraries into a cohesive application runtime without duplicating them:

| Package | Responsibility | Underlying Krewire Modules |
|---|---|---|
| `krewire` (root) | `Application`, `Module` & `Provider` lifecycle (`Boot`, `Run`, `Shutdown`) | Composes all framework subsystems |
| `container/` | Typed & named DI container | `go.krewire.com/core/app` |
| `config/` | Normalized runtime config & env parsing | `go.krewire.com/core/env` |
| `http/` | Hardened HTTP kernel, Request ID, panic recovery, CORS, security headers, `/healthz`, `/readyz`, `/metrics` | `go.krewire.com/web/router`, `go.krewire.com/security/http`, `go.krewire.com/observability/telemetry`, `go.krewire.com/core/app` |
| `data/` | Swappable cache/data ports without driver lock-in | `go.krewire.com/data/cache` |
| `ui/` | `.kiw` SSG/SSR mounting, static FS, and `node.Node` rendering | `go.krewire.com/web/server/ssg`, `go.krewire.com/ui/node` |
| `tui/` | Terminal capability detection, prompts, and startup banners | `go.krewire.com/tui/core/prompt`, `go.krewire.com/tui/term` |
| `testkit/` | BDD & HTTP integration test harness | `github.com/krewire/test` |
| `ts/` (`@krewire/framework`) | Modular TypeScript framework (`container.ts`, `http.ts`, `bridges.ts`, `index.ts`) | `@krewire/config`, `@krewire/errors`, `@krewire/log`, `@krewire/ui`, `@krewire/tui`, `@krewire/test` |

## Quality Gates

```bash
gofmt -l . && go vet ./... && CGO_ENABLED=0 go build ./... && go test ./...
cd ts && npm install && npm run build && npm test
```
