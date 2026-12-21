---
title: "Upgrade Guide"
description: "Versioning policies, krew CLI upgrade instructions, multi-module Go updates, and migrating to zero-configuration."
date: "2026-12-02"
---

# Upgrade Guide

This guide details the versioning policies, CLI and module upgrade procedures, and zero-configuration architecture across the Krewire ecosystem.

---

## 1. Versioning Strategy & Compatibility Promise

Krewire strictly adheres to **Semantic Versioning (SemVer 2.0.0)** across the ecosystem:

$$\text{vMAJOR}.\text{MINOR}.\text{PATCH}$$

- **`PATCH` releases (`v0.1.0` → `v0.1.1`):** Bug fixes, performance optimizations, and documentation updates. Intended to be fully backward compatible with no breaking changes; this is a release policy, not yet enforced by an automated compatibility check.
- **`MINOR` releases (`v0.1.0` → `v0.2.0`):** New workload capabilities, additive packages, and new CLI flags:
  > *"New capabilities are introduced as additive packages; breaking changes are not allowed in minor/patch releases."*
- **`MAJOR` releases (`v1.0.0`):** Significant architectural evolutions. Any backward-incompatible changes are preceded by deprecation warnings and automated migration helpers.

---

## 2. Upgrading the `krew` CLI

To upgrade your local installation of `krew` to the latest release:

### Option A: Self-Update

If `krew` is already installed:

```bash
krew self-update
```

### Option B: Shell Script (Linux & macOS)

Re-run the automated installer:

```bash
curl -fsSL https://krewire.com/scripts/install.sh | sh
```

The script automatically detects your CPU architecture, downloads the latest binary, and installs it into `/usr/local/bin/krew` (or `~/.local/bin/krew`).

### Option C: Via `go install`

```bash
go install github.com/krewire/krew/cli@latest
```

### Verify the Updated Version

```bash
krew version
```

---

## 3. Upgrading Go Dependencies

Krewire follows the **Pure Multi-Module Monorepo** rule: repositories do **not** have a root `go.mod`. Instead, each domain library (`web`, `orm`, `ui/components`, `hub/sqlite`, etc.) is its own independent Go module.

Update only the specific modules your application imports:

```bash
# Example: update the Krewire modules your project uses
go get -u github.com/krewire/krewire/web@latest github.com/krewire/krewire/orm@latest github.com/krewire/ui/components@latest

# Prune unused dependencies and sync go.sum
go mod tidy
```

Run the verification suite to confirm compatibility:

```bash
krew verify
# Or standard Go gates
gofmt -l .
go vet ./...
CGO_ENABLED=0 go test ./...
```

---

## 4. Migrating to Zero-Configuration (Optional zero-configuration conventions)

Krewire operates **zero-configuration by default**. A zero-configuration layout is **no longer required** for standard projects and may be safely deleted if you only used default values.

### What `krew` Infers Automatically

When zero-configuration conventions is absent, `krew` infers your configuration directly from your repository layout:

- **Project Name & Title:** Inferred from your `go.mod` module basename or workspace directory name.
- **Output Directory & Base URL:** Defaults to `.krewire/build` and `/` (override anytime with `--output` or `--base`).
- **Workload Shape:** Detected automatically from `pages/` (`site`), `content/` (`book`), or `go.mod` + Go entrypoints (`app`, `cli`, etc.).
- **Hybrid Site + Docs Mounting:** If both `pages/` and `content/` exist, `krew` automatically mounts the documentation book at `/docs` with Table of Contents (`TOC`) enabled while `pages/index.kiw` owns `/`.
- **Multilingual i18n (`content/<locale>/docs`):** Localized subdirectories under `content/` (such as `content/en/docs` and `content/id/docs`) are discovered automatically, preferring `en` as the default/fallback locale.
- **Scoped Styling Prefix:** Defaults to `kui-` for KrewireCSS and KrewireTS.

### When to Keep an Optional zero-configuration conventions

You only need zero-configuration conventions when overriding defaults—for example, pinning a custom dev server port, defining `build.depends_on`, or declaring custom `gateway` routes:

```yaml
# Optional override file — omit entirely for zero-config defaults
dev:
  port: 3000

build:
  output: "dist"
```

### Separation of Concerns Matrix

| Setting / Data | Target Location | Rationale |
| :--- | :--- | :--- |
| **Project Identity & Kind** | Auto-inferred from `go.mod` / folder layout (optional override via directory conventions or CLI flags) | Zero boilerplate for standard repositories |
| **Build Output & Dev Port** | Defaults `.krewire/build` and `8080` (optional CLI flags or zero-configuration conventions) | Overrides stay isolated to devtool config |
| **Page Title & SEO** | YAML frontmatter in `.kiw` (`pages/*.kiw`) or Markdown | Content-specific metadata belongs with content |
| **Navigation & Footer** | Reusable `.kiw` layout shells (`layouts/*.kiw`, `components/*.kiw`) | Presentation structure belongs in UI components |
| **Theme & Color Palettes** | KrewireCSS tokens (`ui/styles`) or scoped CSS | Styling variables belong in stylesheets |
| **Database & API Keys** | Environment variables (`.env` / `${env:SECRET_NAME}`) | Sensitive credentials must never be committed |

---

## 5. Clean Section Index Routing

Technical manuscript builds export both `<section>.html` and `<section>/index.html` (for example, `.krewire/build/docs/index.html` and `.krewire/build/docs.html`).

If you host your static site behind Nginx or a Docker container, configure your `try_files` directive to enable clean URLs without trailing-slash redirects:

```nginx
location / {
    try_files $uri $uri.html $uri/index.html $uri/ /index.html =404;
}
```

---

## Next Steps

After understanding the upgrade and zero-configuration model, proceed to hands-on onboarding:

Continue to [**2. Getting Started →**](/getting-started).
