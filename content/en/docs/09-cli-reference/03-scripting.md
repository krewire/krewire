---
title: "Task Automation & Scripting"
description: "Declare custom workflow tasks, build pipelines, and automation scripts directly in zero-configuration conventions with argument forwarding and cross-platform execution."
date: "2026-10-08"
---

# Task Automation & Scripting

Krewire includes a built-in task automation engine directly within `krew`, eliminating the need for `Makefile`, `npm run`, or external task runners.

Tasks are declared in the `scripts:` block of zero-configuration conventions and executed via `krew run <task>`.

---

## Defining Scripts via directory conventions or CLI flags

```yaml
scripts:
  # Simple single-line task
  lint: "golangci-lint run ./..."

  # Sequential multi-command pipeline
  ci:
    - "krew fmt"
    - "krew vet"
    - "krew test"

  # Task with environment variables
  seed:
    cmd: "go run ./cmd/seed/main.go"
    env:
      DB_MODE: "test"

  # Database migration runner
  migrate: "go run ./cmd/migrate/main.go up"
```

---

## Executing Scripts

Run any named script using `krew run`:

```bash
# Run the lint script
krew run lint

# Run the complete CI validation chain
krew run ci
```

### Argument Forwarding

Arguments passed after `--` are automatically forwarded to the target command:

```bash
krew run migrate -- --steps 2
```

The underlying command executes:
```bash
go run ./cmd/migrate/main.go up --steps 2
```

---

## Built-In Ecosystem Tasks

If no script with the specified name is found via directory conventions or CLI flags, `krew run` attempts to execute matching Go files or entry points:

```bash
krew run ./cmd/server/main.go
```

This guarantees a frictionless workflow for both scripted and ad-hoc Go development tasks.
