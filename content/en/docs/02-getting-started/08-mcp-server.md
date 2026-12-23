---
title: "Model Context Protocol (MCP) Server"
description: "Connect AI coding agents to Krewire documentation, the UI component catalog, and the ecosystem manifest through the remote MCP server, or inspect your own workspace with krew mcp."
tags:
  - mcp
  - ai
  - agents
  - ide
---

# Model Context Protocol (MCP) Server

Krewire ships two separate Model Context Protocol servers. They answer different questions and do not share tools:

| | Remote documentation MCP | Local developer MCP |
|---|---|---|
| Where it runs | Hosted at `https://krewire.com/mcp` | On your machine: `krew mcp` |
| What it knows | Official documentation (EN/ID), the `.kiw` UI component catalog, the ecosystem manifest, architecture rules, scaffolding templates | Your current workspace: project shape, routes, metrics, tests, quality gates |
| Transports | HTTP+SSE (`GET /mcp` with `Accept: text/event-stream`, legacy `/mcp/sse`), stateless JSON-RPC over HTTP (`POST /mcp`) | stdio (`krew mcp --stdio`) or local HTTP |
| Tool names | `search_docs`, `get_doc`, … (listed below) | `krew_*` tools (for example `krew_inspect_project`, `krew_verify`) |
| Limitations | Read-only; cannot see your code; search is lexical | Only sees the workspace it is started in; requires `krew` installed |

This page documents the **remote** server. The local server is described by `krew mcp --help` and the [CLI reference](/docs/cli-reference/commands).

---

## 1. Connecting a client

### Cursor (`.cursor/mcp.json`) and Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "krewire": {
      "url": "https://krewire.com/mcp"
    }
  }
}
```

Claude Desktop configuration lives at `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS), `~/.config/Claude/claude_desktop_config.json` (Linux), or `%APPDATA%\Claude\claude_desktop_config.json` (Windows).

To add the local workspace server next to it:

```json
{
  "mcpServers": {
    "krewire-local": {
      "command": "krew",
      "args": ["mcp", "--stdio"]
    }
  }
}
```

### Endpoints and protocol versions

| Endpoint | Method | Purpose |
|---|---|---|
| `/mcp/sse` | GET (`Accept: text/event-stream`) | Opens an SSE session. The first event is `endpoint` with `/mcp/message?sessionId=…`; responses arrive as `message` events. |
| `/mcp/message?sessionId=…` | POST (`Content-Type: application/json`) | Sends one JSON-RPC message for that session. `202 Accepted` means the response was queued for the stream. |
| `/mcp/message` or `/mcp` | POST | Stateless JSON-RPC: the response is the HTTP body. Notifications answer `202`. `GET /mcp` with `Accept: text/event-stream` answers `405` (no server-initiated stream). |
| `/mcp/health` | GET | Liveness: `200` while the process serves requests; the body reports documentation readiness and session counters. |
| `/mcp/ready` | GET | Readiness: `200` only when the documentation index is fully built, otherwise `503`. |

`initialize` negotiates the protocol version: the server answers with the version the client requested when it is one of `2025-06-18`, `2025-03-26`, or `2024-11-05`, and with `2025-06-18` otherwise.

---

## 2. Tools

Every tool is read-only. A successful call returns `isError: false`, a typed object in `structuredContent` (described by the tool's `outputSchema` in `tools/list`), and a text block. For list-style tools the text block keeps the earlier format (a bare JSON array) for older clients; new clients should read `structuredContent`.

| Tool | Arguments | `structuredContent` | Typical errors |
|---|---|---|---|
| `search_docs` | `query` (required; words or a `"quoted phrase"`), `locale` (`en`, `id`, `all`; default `en`), `limit` (1–20, default 5) | `query`, `locale`, `limit`, `count`, `retrieval` (`lexical`), `index_status`, `results[]` with `path`, `clean_path`, `locale`, `title`, `description`, `tags`, `url`, `score`, `excerpt` | `invalid_arguments` (empty query, bad locale, limit < 1), `resource_limit` (limit > 20, query > 256 characters), `unavailable` (no documentation index) |
| `get_doc` | `path` (required; `path` or `clean_path` from `list_docs`/`search_docs`, a `.md` path, or a docs URL), `locale` (`en` or `id`) | The full page: `path`, `clean_path`, `locale`, `title`, `description`, `tags`, `content`, `url` | `not_found` (unknown path), `invalid_arguments`, `unavailable` |
| `list_docs` | `locale` (`en`, `id`, `all`; default `en`) | `locale`, `count`, `index_status`, `documents[]` (metadata, no bodies) | `invalid_arguments`, `unavailable` |
| `list_components` | `category` (optional, case-insensitive) | `category`, `count`, `total`, `categories[]`, `catalog` (source, `ui_version`, `ui_revision`, `parity_verified`), `components[]` | `invalid_arguments` (unknown category; the message lists valid ones) |
| `get_component` | `name` (required, case-insensitive) | The list entry (`name`, `category`, `description`, `file`, `props`, `defaults`, `dependencies`, `styles`, `script`, `preview`, `metadata_status`) plus `template`, `install`, `usage`, `required_components` | `not_found`, `invalid_arguments` |
| `get_ecosystem` | none | The ecosystem manifest: `manifest_version`, `last_verified`, `source_revision`, `inventory_source`, `disclosure_policy`, `repositories[]`, `layer_overrides[]`, `architecture_rules[]` | — |
| `get_architecture_rules` | none | `count`, `rules[]` (`id`, `pillar`, `title`, `description`, `enforcement`) | — |
| `check_layering_rule` | `from`, `to` (required; repository or package names from the manifest) | `allowed`, `from_repo`, `from_layer`, `to_repo`, `to_layer`, `explanation`, `rule` | `not_found` (name not in the manifest), `invalid_arguments` |
| `recommend_packages` | `goal` (required, free text) | `goal`, `workload`, `scaffold_cmd`, `dev_cmd`, `build_cmd`, `go_modules[]`, `directory_tip`, `zero_config_note` | `invalid_arguments` |
| `generate_migration` | `table_name` (required; letters, digits, `_`), `migration_name` (optional) | `table_name`, `migration_name`, `template` (Go source) | `invalid_arguments` |
| `scaffold_project_config` | `template` (`app`, `site`, `book`, `cli`, `worker`, `service`, `gateway`, `infra`; default `site`), `name` | `project_name`, `workload`, `content` | `invalid_arguments` |
| `get_cli_commands` | none | `count`, `commands[]` (`command`, `description`, `usage`, `layer`) | — |

### Result and error contract

- **Stable fields** are the names and types in each tool's `outputSchema` and the error `category` values. **Descriptive fields** (`description`, `excerpt`, `explanation`, `template`, `content`, `score`) may change wording between releases; `score` only orders results within one response.
- A failed tool call returns `isError: true`, a text block starting with the category, and `structuredContent.error` with `category`, `message`, `retryable`, and an optional `hint`. Categories: `invalid_arguments`, `not_found`, `unavailable`, `resource_limit`, `internal`.
- An empty result is not an error: a search without matches returns `isError: false`, `count: 0`, and `results: []`.
- Protocol problems are JSON-RPC errors instead of tool results: unknown tool `-32602`, unknown resource `-32002`, unknown method `-32601`, malformed request `-32600`, invalid JSON `-32700`.

### How search works

`search_docs` is **lexical keyword search**; it does not use embeddings or semantic models. Queries and pages are split into words; common English and Indonesian stopwords are ignored. Title matches weigh most, then tags, path, description, and body text. Body repetition saturates so one word repeated many times cannot dominate, rarer words weigh more, whole words beat prefixes (`migrat` still finds "migrations"), and pages that match more of the query rank higher. A `"quoted phrase"` must appear verbatim. Each result carries a bounded excerpt (at most 200 characters), a description of at most 300 characters, and at most 10 tags, so a response stays under 512 + `limit` × 1,536 bytes. Use `get_doc` to read a full page.

---

## 3. Resources and prompts

| Resource URI | Content |
|---|---|
| `krewire://docs/toc` | English documentation table of contents (`list_docs` metadata) |
| `krewire://ecosystem` | The same manifest `get_ecosystem` returns |
| `krewire://components` | The full component catalog with provenance (`list_components` without a filter) |
| `krewire://architecture-rules` | Architecture rules (`get_architecture_rules`) |
| `krewire://rules` | Alias of `krewire://architecture-rules` |

| Prompt | Purpose |
|---|---|
| `krewire-architect` | Guidance for building projects with Krewire's zero-config workflow and modular Go packages |
| `kui-component-builder` | Guidance for writing accessible `.kiw` components with KrewireCSS and KrewireTS |
| `krewire-migrator` | Guidance for code-first Go migrations with `orm/migrate` |

### Where the data comes from

- **Components** are compiled from the `ui/components` package of [`krewire/go`](https://github.com/krewire/go) (formerly the `krewire/ui` repository). The pinned upstream revision is recorded in `mcp/mcp/components.lock.json` in the `krewire.com` repository and checked in CI; `list_components` reports it in `catalog.ui_revision` and `catalog.parity_verified`.
- **Ecosystem data** comes from the reviewed manifest `mcp/mcp/ecosystem.json`, compared against the GitHub organization inventory. Private repositories are summarized (name, layer, role, status) without module lists or descriptions.

---

## 4. Examples

Stateless calls work with any HTTP client:

```bash
curl -s https://krewire.com/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_doc","arguments":{"path":"getting-started/mcp-server","locale":"en"}}}'
```

```bash
curl -s https://krewire.com/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_docs","arguments":{"query":"\"zero config\" site","limit":3}}}'
```

An SSE session: keep the stream open in one terminal and post to the `endpoint` it prints in another.

```bash
curl -N -H 'Accept: text/event-stream' https://krewire.com/mcp/sse
curl -s "https://krewire.com/mcp/message?sessionId=<id from the endpoint event>" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/list"}'
```

---

## 5. Limits and troubleshooting

| Symptom | Meaning and fix |
|---|---|
| `413 Payload Too Large` | Request bodies are limited to 1 MiB. |
| `415 Unsupported Media Type` | Send `Content-Type: application/json` (for example `curl -H 'Content-Type: application/json'`). |
| `405 Method Not Allowed` | `/mcp/sse` accepts GET only, `/mcp/message` accepts POST only; the `Allow` header lists valid methods. |
| `404` with error `-32011` | The `sessionId` is unknown or expired (closed stream, 30 minutes idle, or server restart). Open a new SSE stream. |
| `503` with error `-32012` and `Retry-After` | That session's response queue is full because the client is not reading its SSE stream. Drain the stream and retry. |
| `503` on `/mcp/sse` | The server is at its concurrent session limit or shutting down; retry after the `Retry-After` delay. |
| Tool returns `unavailable` | The documentation index is not loaded; `/mcp/ready` answers `503` until it is. |
| Tool returns `not_found` from `get_doc` | Use a `path` or `clean_path` exactly as returned by `list_docs` or `search_docs`. |
