---
title: "Upgrade Guide"
description: "How to upgrade the krew CLI, independent Go modules, and static docs builds cleanly."
date: "2026-12-22"
---

# Upgrade Guide

How to keep **`krew`**, your **Krewire Libraries** (`pkg.krewire.com/go/*`), and your **`.krewire/build/`** output up to date.

---

## 1. Upgrading the `krew` CLI

```bash
# Self-update an existing installation
krew self-update

# Or install directly via Go
go install github.com/krewire/krew/cli@latest

# Verify installed version
krew version
```

---

## 2. Upgrading Go Modules

Each library in `go/` is an independent Go module with its own `go.mod`. Update only the modules your application imports:

```bash
go get -u pkg.krewire.com/go/app@latest pkg.krewire.com/go/ui@latest pkg.krewire.com/go/data@latest
go mod tidy
```

Verify with the standard Go quality gates:

```bash
gofmt -l .
go vet ./...
go test ./...
CGO_ENABLED=0 go build ./...
```

---

## 3. Upgrading TypeScript Packages

Update only the `@krewire/*` packages used by your frontend project (`ai`, `app`, `core`, `mcp`, `security`, `test`, `tui`, `ui`, `web`):

```bash
npm install @krewire/ui@latest
```

---

## 4. Clean Builds & Automatic Cache Busting

`krew build` writes output to **`.krewire/build/`** by default (override with `--output`).

For both site and book builds (`krew build --target book`), `krew` automatically appends an **8-character SHA-256 content hash** to `assets/krewire.css` and `assets/krewire.js` links:

```html
<link rel="stylesheet" href="/assets/krewire.css?v=6fbcff1b">
<script src="/assets/krewire.js?v=1b74c487" defer></script>
```

Whenever CSS or JS changes, rebuild with `krew build` and redeploy — browsers and CDNs fetch the new file immediately without manual version bumps.

---

## 5. Clean URLs Behind Nginx

For static book/site exports, configure Nginx to resolve extensionless routes cleanly:

```nginx
location / {
    try_files $uri $uri.html $uri/index.html $uri/ /index.html =404;
}
```

---

Next: [**1.5 Licensing →**](/overview/licensing).
