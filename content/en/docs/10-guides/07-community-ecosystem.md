---
title: Community Ecosystem & Plugin Authoring
description: How to build, verify, and publish community adapters, CLI plugins, UI packages, and starter templates in the Krewire ecosystem.
---

# Community Ecosystem & Plugin Authoring

Krewire separates a small, Pure-Go standard-library core (`krewire`) from a community extension ecosystem of adapters, CLI plugins, UI component packages, and starter templates. Anyone can build and distribute features for Krewire without forking the core toolchain.

Krewire as a whole is a mixed-license ecosystem, not a single open-source project: each repository is licensed by its own `LICENSE` file. See §5 (Licensing Boundaries) below before you build on, contribute to, or redistribute Krewire code.

## 1. Extension Surfaces

### External CLI Plugins (`krew-<name>`)

When you run `krew <name> [args...]`, the `krew` CLI automatically checks `~/.krew/plugins` (`$KREW_PLUGIN_DIR`) and your `PATH` for an executable named `krew-<name>` and forwards arguments, standard I/O, and exit codes.

Scaffold, verify, and install a conformance-ready plugin starter in seconds:

```bash
krew plugin new hello
krew plugin verify ./krew-hello
krew plugin install ./krew-hello
krew hello
```

Manage installed plugins with `krew plugin list` and `krew plugin remove hello`. You can also install remote Go module plugins directly via `krew plugin install github.com/owner/krew-hello@latest`.

### Hub Port & Adapter Modules

Third-party database drivers, cache backends, and frontend bridges implement core interfaces (such as `orm.DB`, `cache.Driver`, or `storage.Provider`) and follow the `pkg.krewire.com/go/core/plugin` contract. Community authors can publish Go modules in their own repositories and register them in the ecosystem index.

### `.kiw` UI Packages & Starter Templates

- **UI Packages**: Package reusable `.kiw` components as standard Go modules and manage them with `krew pkg`.
- **Starter Templates**: Publish Git repositories compatible with `krew new <project> --template <git-url>`.

## 2. Ecosystem Registry & Discovery

The curated community registry index is hosted statically at `https://krewire.github.io/registry/ecosystem.json`.

Search packages from the CLI:

```bash
krew plugin search postgres
krew plugin search --json
```

To list a community package in the registry, open a Pull Request to `krewire/krewire.github.io` adding an entry to `public/registry/ecosystem.json` with your `name`, `kind` (`plugin`, `adapter`, `ui`, or `template`), `module`, `repo`, `description`, `license`, and conformance verification status.

## 3. Conformance & Security Checklist

Community packages aiming for the `verified-community` badge should satisfy:

- **Pure-Go Build**: Compiles cleanly with `CGO_ENABLED=0 go build ./...`.
- **Static Hygiene**: Passes `gofmt -l .`, `go vet ./...`, and `go test ./...`.
- **Zero Hardcoded Secrets**: Reads credentials dynamically from environment variables or `.env`.
- **Downward Layering**: Never imports higher-layer platform internals (`auth`, `cloud`, `dash`).

## 4. Open Governance: RFCs & Working Groups

- **Open RFCs**: Proposed additions to core interfaces (Layer 1–3) are discussed openly via GitHub Discussions before stabilizing.
- **Working Groups**: Contributors self-organize around domain areas including Runtime & Web, Hub & Data Adapters, UI & `.kiw` Design System, CLI & Agent Tooling, and Documentation & i18n.
- **Permanent Open-Core Guarantee**: Core layers (Layer 0 through Layer 3) in the MIT-licensed repositories listed in §5 — the `krewire` kernel and domain modules, the `krew` CLI, starter templates, and the `ui` design system — remain MIT-licensed permanently so community authors can build and ship extensions with long-term certainty. The guarantee does not cover the proprietary repositories (`auth`, `cloud`, `dash`, `internal`), hosted or commercial Krewire services, or Krewire as a whole.

## 5. Licensing Boundaries

Licenses are granted per repository by each repository's root `LICENSE` file. If this page and a `LICENSE` file disagree, the `LICENSE` file governs. Repository visibility and license were verified on 2026-12-11 against GitHub metadata (12 active repositories: 8 public, 4 private).

| Repository | Visibility | Root `LICENSE` |
| :--- | :--- | :--- |
| [`krewire`](https://github.com/krewire/krewire/blob/main/LICENSE) | Public | MIT |
| [`krew`](https://github.com/krewire/krew/blob/main/LICENSE) | Public | MIT |
| [`agent`](https://github.com/krewire/agent/blob/main/LICENSE) | Public | MIT |
| [`hub`](https://github.com/krewire/hub/blob/main/LICENSE) | Public | MIT |
| [`tui`](https://github.com/krewire/tui/blob/main/LICENSE) | Public | MIT |
| [`ui`](https://github.com/krewire/ui/blob/main/LICENSE) | Public | MIT |
| [`krewire.com`](https://github.com/krewire/krewire.com/blob/main/LICENSE) | Public | MIT |
| [`krewire.github.io`](https://github.com/krewire/krewire.github.io/blob/main/LICENSE) | Public | MIT |
| `auth`, `cloud`, `dash`, `internal` | Private | Proprietary |

> **Repository inventory drift (2026-12-22):** the `hub`, `tui`, `ui`, and `internal` repositories listed above are no longer in the Krewire organization. The `hub`, `tui`, and `ui` code now lives in [`krewire/go`](https://github.com/krewire/go) (MIT); the `krewire` row predates the rename of the libraries repository to `krewire/go`. Re-verifying this table is tracked in [krewire/go#831](https://github.com/krewire/go/issues/831).

- **MIT foundation**: The MIT License of a repository applies to that repository's code only. It is not a license grant for any other repository or for Krewire's products and services as a whole.
- **Proprietary components**: `auth`, `cloud`, and `dash` are private enterprise platforms and `internal` is the private maintainer hub. Their code is proprietary and is not covered by the MIT foundation or the open-core guarantee.
- **Contributions**: Code contributed to an MIT-licensed repository is licensed under that repository's MIT License.
- **Your extensions**: Plugins, adapters, UI packages, and templates you publish in your own repositories are licensed by you. Declare that license in the registry `license` field (§2).
- **Participation is not a license grant**: Taking part in RFCs, working groups, the registry, or the `verified-community` program grants no rights beyond those in the relevant `LICENSE` file.

Canonical sources: the [Licensing](/overview/licensing) overview, the [Open Core & Licensing](/guides/open-core-and-licensing) guide, and the core [Open-Source Core and Commercial Boundaries policy (GOV-001)](https://github.com/krewire/krewire/blob/main/docs/foundation/open-source-and-commercial-boundaries.md). The ecosystem-wide licensing decision is tracked in [krewire/internal#14](https://github.com/krewire/internal/issues/14) (private repository; maintainers only).
