# Krewire Framework (`github.com/krewire/krewire`)

> **Production-ready, modular composite application framework built on Krewire Libraries, UI, TUI, and Testing — flexible and zero vendor lock-in.**

Krewire Framework composes existing ecosystem libraries into a cohesive application runtime without duplicating them:

| Package | Responsibility | Underlying Krewire Modules |
|---|---|---|
| `krewire` (root) | `Application`, `Module` & `Provider` lifecycle (`Boot`, `Run`, `Shutdown`) | Composes all framework subsystems |
| `container/` | Typed & named DI container | `pkg.krewire.com/go/core/app` |
| `config/` | Normalized runtime config & env parsing | `pkg.krewire.com/go/core/env` |
| `http/` | Hardened HTTP kernel, Request ID, panic recovery, CORS, security headers, `/healthz`, `/readyz`, `/metrics` | `pkg.krewire.com/go/web/router`, `pkg.krewire.com/go/security/http`, `pkg.krewire.com/go/observability/telemetry`, `pkg.krewire.com/go/core/app` |
| `data/` | Swappable cache/data ports without driver lock-in | `pkg.krewire.com/go/data/cache` |
| `ui/` | `.kiw` SSG/SSR mounting, static FS, and `node.Node` rendering | `pkg.krewire.com/go/web/server/ssg`, `pkg.krewire.com/go/ui/node` |
| `tui/` | Terminal capability detection, prompts, and startup banners | `pkg.krewire.com/go/tui/core/prompt`, `pkg.krewire.com/go/tui/term` |
| `testkit/` | BDD & HTTP integration test harness | `pkg.krewire.com/go/devtools/krewtest` |
| `pkg-site/` & `cmd/krewire-pkg/` | Unified polyglot package registry (`pkg.krewire.com`) | `pkg.krewire.com/go/web/registry`, Krewire UI (`.kiw`) |
| `ts/` (`@krewire/framework`) | Modular TypeScript framework (`container.ts`, `http.ts`, `bridges.ts`, `index.ts`) | `@krewire/core`, `@krewire/ui`, `@krewire/tui`, `@krewire/test` |

## Quality Gates

```bash
gofmt -l . && go vet ./... && CGO_ENABLED=0 go build ./... && go test ./...
cd ts && npm install && npm run build && npm test
```
