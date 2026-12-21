---
title: "Contributing"
description: "Contributor workflow, architectural invariants, quality gates, and bilingual documentation rules for the Krewire ecosystem."
date: "2026-12-02"
---

# Contributing

Contributions to the **Krewire Ecosystem** (`https://github.com/krewire`) are governed by shared architectural invariants, trunk-based workflows, and mandatory quality gates across all repositories.

---

## 1. Language & Documentation Standards

- **Repository Artifacts in English:** All code, comments, docstrings, commit messages, ADRs, test cases, and specifications must be written in **English**.
- **Bilingual Documentation Parity (`krewire.com`):** Updates to the documentation portal in `krewire.com` must maintain 1:1 parity between English (`content/en/docs/`) and Indonesian (`content/id/docs/`), verified by `scripts/py/check-i18n-parity.py`.

---

## 2. Architectural Invariants

Every pull request must preserve the **6-Layer Pyramid Architecture**:

1. **Pure Multi-Module Monorepo:** Never add a `go.mod` at a repository root. Every module lives in `<repo>/<module>/go.mod` and is coordinated locally via `go.work`.
2. **Third-Party Isolation (`hub/*`):** Foundational `krewire/*` modules must remain 100% Go Standard Library. External database drivers (`modernc.org/sqlite`, `github.com/jackc/pgx/v5`, `github.com/go-sql-driver/mysql`, `redis`) and frontend compiler bridges (`svelte`, `tailwind`, `vue`) enter exclusively via `hub/*`.
3. **Downward-Only Dependencies:** Dependencies flow strictly downward (`Layer N → Layer < N`). Lower layers must never import higher layers.
4. **Tooling Isolation:** Domain modules (`krewire/*`) must never import `krew` or `agent`.
5. **Zero Lateral Peer Coupling:** Sibling platforms (`cloud`, `auth`, `krew`, `dash`) never import each other directly; communication happens via API gateways, OIDC federation, or asynchronous events.
6. **Pure-Go (`CGO_ENABLED=0`):** All Go code must compile cleanly with `CGO_ENABLED=0`.

---

## 3. Contribution Workflow

1. **Start from a GitHub Issue:**
   Discover open tasks in the target repository and reference the issue number (`ref #<IssueNumber>`):
   ```bash
   gh issue list -R krewire/<repo-name> --state open
   ```
2. **Trunk-Based Branching:**
   Branch from `main` using descriptive prefixes (`feat/<name>`, `fix/<name>`, `refactor/<name>`, `docs/<name>`), keeping commits focused ($\le 300$ lines of code per commit).
3. **Conventional Commits:**
   Use standard prefixes: `feat(<scope>): ...`, `fix(<scope>): ...`, `docs(<scope>): ...`, `refactor(<scope>): ...`, `test(<scope>): ...`, `chore(<scope>): ...`.
4. **Bottom-Up Cross-Repo Ordering:**
   When changes span multiple repositories, commit in dependency order:
   `krewire` → `hub` → `ui` / `tui` → `auth` / `cloud` / `krew` → `dash` / `internal` / `krewire.com`.

---

## 4. Mandatory Quality Gates

Before opening a pull request, every touched repository must pass all four Go quality gates:

```bash
gofmt -l .                     # Must return 0 lines
go vet ./...                   # Must exit with code 0
go test -v ./...               # All unit and layering tests must pass
CGO_ENABLED=0 go build ./...   # Pure-Go compilation must succeed
```

When contributing documentation to `krewire.com`, also verify bilingual parity:

```bash
python3 scripts/py/check-i18n-parity.py
```

---

## 5. Community Channels

- **Source Repositories:** [github.com/krewire](https://github.com/krewire)
- **Discussions & Feedback:** [github.com/krewire/krewire.com/discussions](https://github.com/krewire/krewire.com/discussions)

---

## Next Steps

- Proceed to [**1.7 Sponsorship →**](/overview/sponsorship)
- Or continue to [**2. Getting Started →**](/getting-started)
