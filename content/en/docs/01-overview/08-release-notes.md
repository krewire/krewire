---
title: "Release Notes"
description: "Summary of notable releases, new APIs, CLI commands, and breaking changes across Krewire Libraries and krew."
date: "2026-12-22"
---

# Release Notes

This page tracks notable releases across Krewire Go Libraries (`pkg.krewire.com/go/*`) and the `krew` CLI.

---

## v0.4.3 (2026-12-22)

### Highlights

- **Unified Go module versioning** — all 17 canonical modules in `go.work` (`ai`, `api`, `app`, `async`, `cloud`, `core`, `data`, `devtools`, `mcp`, `messaging`, `observability`, `runtime`, `security`, `testing`, `tui`, `ui`, `web`) share the aligned release tag `v0.4.3` (`<module>/v0.4.3`).
- **Standalone Testing Library (`pkg.krewire.com/go/testing`)** — BDD suites (`Describe`, `It`), fluent assertions (`Expect`), HTTP test chains, golden/snapshot helpers, HTML/browser testing, coverage parsing, and `testgate` are now available from one import path with package name `test`.
- **`krew test` subcommands** — run tests using `krew test run`, `krew test watch`, `krew test coverage` (`cover`), `krew test list`, `krew test update`, and `krew test gate`, while keeping full compatibility with existing flags.

### Breaking Changes

- Replace `pkg.krewire.com/go/devtools/testing` and `pkg.krewire.com/go/devtools/krewtest` with `pkg.krewire.com/go/testing` (`package test`).

---

## v0.4.2 (2026-12-22)

### Highlights

- **Updated `krew new --app` scaffold** — generated projects use current import paths (`pkg.krewire.com/go/core/config`, `pkg.krewire.com/go/security/validation`, `pkg.krewire.com/go/web/server`).

---

## v0.4.1 (2026-12-22)

### Highlights

- **Krewire UI component rendering in `ViewEngine`** — `.kiw` views rendered from `pkg.krewire.com/go/app` automatically resolve built-in Krewire UI components (`<Badge>`, `<Alert>`, `<Input>`, `<Button>`, `<Card>`, and the full component catalog).
- **Direct middleware composition** — `web.Middleware` now aliases `router.Middleware`, so `r.Use(web.CSRF())` works without type conversion.

---

## v0.4.0 (2026-12-22)

### Highlights

- **Zero-config views directory discovery** — `app.New(...)` automatically detects `views/`, `web/views/`, or `resources/views/` when present.
- **ViewEngine & controller wiring** — added `WithViews`, `WithViewsDir`, `View`, and `RegisterController(prefix, ctrl)` on `Application` (`pkg.krewire.com/go/app`).
- **Two-phase service providers** — added `BootableProvider` (`Register` followed by `Boot`) so all container bindings are registered before boot hooks run.
- **Database migrations & domain-first scaffolding**:
  - `DATABASE_URL` auto-connect and `WithMigrations(fsys)` run automatically during `Boot`.
  - Added `krew make model -m <Name>` and `krew make resource <Name>` for domain-first `model.go` + `repository.go` + migration generation.
  - Added `krew migrate {rollback,reset,refresh,fresh}`.
- **Controller helpers** — added `View`, `Render`, `HTML`, and `Redirect` on `web.BaseController`.

---

## Upgrading

Update your Go dependencies to `v0.4.3` and reinstall `krew` from source:

```bash
go get pkg.krewire.com/go/app@v0.4.3 pkg.krewire.com/go/testing@v0.4.3
go mod tidy
```

For step-by-step migration guidance across releases, see the [Upgrade Guide](/overview/upgrade-guide).
