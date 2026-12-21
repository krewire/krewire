---
title: "Contributing"
description: "Practical contributor workflow, module boundaries, commit conventions, and quality gates across Krewire repositories."
date: "2026-12-22"
---

# Contributing

Contributions to **Krewire** (`https://github.com/krewire`) follow clean module boundaries, Conventional Commits, and one shared set of Go quality gates.

---

## 1. Language & Documentation Rules

- **Stored artifacts in English:** Code, comments, commit messages, and specs are written in English.
- **Bilingual docs (`krewire/content/`):** Keep English (`content/en/docs/`) and Indonesian (`content/id/docs/`) chapters aligned in structure and facts.
- **Docs live in `krewire`:** `docs.krewire.com` is built from `krewire/content/` with `krew build --target book` into `.krewire/build/`.

---

## 2. Architectural Rules

1. **One manifest per module:** Keep `<lang>/<module>/<submodule>/` clean with one `go.mod` or `package.json` per module. Multi-module repos use `go.work` and no root `go.mod`.
2. **Downward-only dependencies:** Libraries (`go/`, `ts/`) never import `krew/` or product apps (`auth/`, `cloud/`, `dash/`, `course/`, `krewire.com/`).
3. **Zero lateral peer imports:** Products communicate via API, OIDC, or events — never direct peer imports.
4. **Polyglot ownership:** Browser TypeScript/JS lives in `ts/ui/`; Go (`go/ui/`) handles `.kiw` parsing, SSR, CSS bundling, and asset embedding.
5. **No hardcoding:** Never hardcode secrets, URLs, ports, or duplicate inline `<style>` / `<script>` blocks.
6. **Prefix-free CSS:** Use prefix-free class names and canonical tokens from `go/ui/styles/src/tokens.css`.

---

## 3. Workflow & Quality Gates

Use Conventional Commits (`<type>(<scope>): <description>`) and verify every touched Go module before pushing:

```bash
gofmt -l .                     # Must output 0 lines
go vet ./...                   # Must exit 0
go test ./...                  # All tests must pass
CGO_ENABLED=0 go build ./...   # Pure-Go build must succeed
```

---

## 4. Channels

- **Repositories:** [github.com/krewire](https://github.com/krewire)
- **Discussions:** [github.com/krewire/krewire.com/discussions](https://github.com/krewire/krewire.com/discussions)

---

Next: [**1.7 Sponsorship →**](/overview/sponsorship).
