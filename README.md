# Krewire Framework (`github.com/krewire/krewire`)

> **Unified composite application framework built on Krewire: Libraries + TUI + UI + Test — flexible and zero vendor lock-in.**

Krewire Framework composes the four core open-source pillars into a cohesive, swappable application runtime:

- **Libraries** ([krewire/go](https://github.com/krewire/go), [krewire/ts](https://github.com/krewire/ts)): `core/env`, `core/log`, `security/http`, `web/router`, `@krewire/config`, `@krewire/errors`, `@krewire/log`.
- **TUI** ([krewire/tui](https://github.com/krewire/tui)): `go.krewire.com/tui/core/prompt`, `go.krewire.com/tui/term`, `@krewire/tui` via `app.Prompt(...)` and `app.Banner(...)`.
- **UI** ([krewire/ui](https://github.com/krewire/ui), `go.krewire.com/web/server/ssg`): `.kiw` static/SSR site mounting (`app.MountSite`, `krewire.BuildSite`) and `node.Node` rendering (`krewire.RenderNode`, `@krewire/ui`).
- **Test** ([krewire/test](https://github.com/krewire/test)): `github.com/krewire/krewire/testkit` and `@krewire/test` for BDD & HTTP assertions (`Describe`, `Expect`, `testkit.New`).

## Quality Gates

```bash
gofmt -l . && go vet ./... && CGO_ENABLED=0 go build ./... && go test ./...
cd ts && npm install && npm run build && npm test
```
