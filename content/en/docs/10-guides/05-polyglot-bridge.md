---
title: Polyglot Bridge & Existing Projects
description: Adopt Krewire incrementally in Go, TypeScript, Python, PHP, and Rust projects with shared contracts and unified CLI tooling.
---

# Polyglot Bridge & Existing Projects

Krewire connects existing projects across **Go, TypeScript/Node, Python, PHP, and Rust** under a single CLI (`krew`), shared runtime conventions (`KRW_*`), and consistent cross-service contracts.

## 1. Adopt an Existing Project

Run `krew init --adopt` inside any existing repository. `krew` automatically detects your language manifest (`go.mod`, `package.json`, `pyproject.toml`, `requirements.txt`, `composer.json`, or `Cargo.toml`) and reports the matching Krewire bridge package without requiring a rewrite:

```bash
krew init --adopt --no-input
```

| Ecosystem | Manifest | Krewire Bridge |
|---|---|---|
| Go | `go.mod` | `pkg.krewire.com/go/app` |
| TypeScript / Node | `package.json` | `@krewire/core` + `@krewire/ui` |
| Python | `pyproject.toml`, `requirements.txt` | `krewire` |
| PHP | `composer.json` | `krewire/core` |
| Rust | `Cargo.toml` | `krewire-core` / `krewire-bridge` |

## 2. Shared Cross-Language Contract

Every language bridge implements the same three primitives so services in different languages interoperate seamlessly:

1. **Runtime Environment (`KRW_*`)**: `KRW_ENV` (`local` default), `KRW_DEBUG` (`1`/`true`/`yes`), `KRW_AUTH_URL`, and `KRW_REQUEST_ID`.
2. **Bearer Token Extraction**: Case-insensitive `Authorization: Bearer <token>` parsing for Krewire Auth / OIDC tokens.
3. **Canonical Error Envelope**:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "missing token",
    "request_id": "req-123"
  }
}
```
