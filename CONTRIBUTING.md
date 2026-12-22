# Contributing to `krewire/krewire`

This repository hosts the bilingual Krewire documentation site deployed to `https://docs.krewire.com/` (`krewire-docs`).

## Rules

- Keep repository artifacts, commits, and code examples in **English**.
- Maintain parity between English (`content/en/docs/`) and Indonesian (`content/id/docs/`) chapters.
- Ground every documented command, module path, and count in what is actually implemented in the codebase.
- Do not reintroduce retired terms (`Krewire Framework`, `UI Framework`, `TUI Framework`, `Testing Framework`) — use **Krewire Libraries**, **UI Library**, **TUI Library**, and **Testing Library**.
- Always build into `.krewire/build/` using the canonical `krew build --target book` command.
- Describe Go Libraries dependencies exactly as the normative [Dependency Policy](https://github.com/krewire/go/blob/main/docs/foundation/dependency-policy.md) in `krewire/go` states them: standard library, first-party libraries on the same or a lower layer (same layer only while acyclic), and approved official drivers; no upward imports and no cycles, test imports included. Do not reintroduce "strict downward-only" or "100% standard library" claims.

## Build & Verify

```bash
krew build --target book --input content/en/docs --output .krewire/build --base /
krew build --target book --input content/id/docs --output .krewire/build/id --base /id/
docker compose -f docker-compose.docs.yml up -d --build
```

Use Conventional Commits (`<type>(<scope>): <description>`) for all changes.
