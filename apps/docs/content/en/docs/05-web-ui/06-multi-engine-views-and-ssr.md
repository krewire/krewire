---
title: "Multi-Engine Views, SSR Adapters & AppPhase"
description: "Guide to rendering .kiw, .go, .md, .vue, .jsx, .tsx, .astro, .svelte, .blade.php, and Livewire views with pluggable SSR adapters and deterministic AppPhase lifecycle tracking."
date: "2026-12-26"
---

# Multi-Engine Views, SSR Adapters & AppPhase

Applications built on `pkg.krewire.com/go/app` decouple domain logic from presentation engines through a unified, frontend-agnostic **View & Renderer** contract (`app.View`, `app.Renderer`, `app.RendererRegistry`) and a deterministic **AppPhase** runtime state machine.

---

## 1. Supported View Engines

`app.DetectViewEngine(name)` infers the rendering engine automatically from the template or component filename extension, and `app.RegisterDefaultRenderers(reg, fsys)` registers default adapters for every supported engine:

| Engine ID | Extensions | Adapter | Default Rendering Mode |
| :--- | :--- | :--- | :--- |
| `kiw` | `.kiw` | `app.KiwRenderer` | Native server-side HTML rendering with automatic CSRF token injection |
| `go` | `.go` | `app.GoUIRenderer` | Declarative Go UI component trees (`github.com/krewire/ui/web/node`) |
| `md` | `.md`, `.markdown` | `app.MarkdownRenderer` | Sanitized Markdown-to-HTML rendering (`pkg.krewire.com/go/web/markdown`) |
| `tui` | `.tui`, `.term` | `app.TUIRenderer` | Terminal screen and command output rendering (`github.com/krewire/ui/tui`) |
| `vue` | `.vue` | `app.IslandRenderer` | SSR adapter when attached, else `<krewire-island data-engine="vue">` envelope |
| `jsx` | `.jsx` | `app.IslandRenderer` | SSR adapter when attached, else `<krewire-island data-engine="jsx">` envelope |
| `tsx` | `.tsx` | `app.IslandRenderer` | SSR adapter when attached, else `<krewire-island data-engine="tsx">` envelope |
| `astro` | `.astro` | `app.IslandRenderer` | SSR adapter when attached, else `<krewire-island data-engine="astro">` envelope |
| `svelte` | `.svelte` | `app.IslandRenderer` | SSR adapter when attached, else `<krewire-island data-engine="svelte">` envelope |
| `blade` | `.blade.php` | `app.BladeRenderer` | SSR adapter when attached, else `<krewire-island data-engine="blade">` envelope |
| `livewire` | `.livewire.php`, `.livewire.blade.php` | `app.LivewireRenderer` | SSR adapter when attached, else Livewire `wire:id` / `wire:snapshot` envelope |

---

## 2. View Lifecycle & Refresh Strategies

Both Go (`pkg.krewire.com/go/app/view`) and TypeScript (`@krewire/ui/runtime`) share the same six-phase view lifecycle and three refresh modes:

- **Lifecycle phases:** `mount` → `boot` → `hydrate` → `before_update` → `on_update` → `after_update`
- **Refresh modes:** `full` (full-page SSR navigation), `partial` (targeted fragment or island update), `stream` (progressive streamed update)

```go
return c.Render(res, req, app.View{
    Name:     "pages/Dashboard.tsx",
    Props:    map[string]any{"user": "Ada"},
    Refresh:  app.RefreshPartial,
    Fragment: "main-slot",
})
```

---

## 3. Server-Side Rendering (SSR) Adapters

### 3.1 Configuration-Driven Auto-Wiring (`krewire.yaml` / `ENV`)

Set `ssr_endpoint` (or `SSR_ENDPOINT`) to automatically wire `app.HTTPSSRAdapter` during `app.New(cfg)` and `WithViews(...)` while keeping `.kiw`, `.go`, and `.md` native:

```yaml
name: my-app
ssr_endpoint: http://127.0.0.1:13714/render
ssr_timeout: 5s
ssr_engines:
  - vue
  - tsx
  - blade
  - livewire
```

Equivalent environment variables follow 12-Factor precedence (`Struct Defaults < YAML < ENV`):

```bash
SSR_ENDPOINT=http://127.0.0.1:13714/render
SSR_ENGINES=vue,tsx,blade,livewire
SSR_TIMEOUT=5s
```

### 3.2 Programmatic SSR Wiring (`HTTPSSRAdapter` & `CommandSSRAdapter`)

```go
// Option A: External HTTP SSR worker (Node/Bun/Deno/PHP/Octane)
httpSSR := app.NewHTTPSSRAdapter("http://127.0.0.1:13714/render")
a.Renderers().AttachSSR(httpSSR.Render, "vue", "jsx", "tsx", "astro", "svelte")

// Option B: Direct executable execution (no shell)
cmdSSR := app.NewCommandSSRAdapter("php", "scripts/ssr-render.php")
a.Renderers().AttachSSR(cmdSSR.Render, "blade", "livewire")
```

Both adapters enforce bounded execution timeouts (`DefaultSSRTimeout = 5s`) and response size limits (`DefaultSSRMaxBytes = 4 MiB`), accepting either JSON (`SSRResponse`) or raw `text/html`.

---

## 4. Application Lifecycle Phases (`AppPhase`)

Every `app.Application` exposes its deterministic, thread-safe runtime state through `a.Phase()` and notifies observers via `a.OnPhaseChange(fn)`:

```text
created → before_boot → migrating → registering → booting → starting → ready → draining → stopping → stopped
```

```go
a.OnPhaseChange(func(prev, next app.AppPhase) {
    a.Log().Info("phase changed", "from", prev, "to", next)
})
```

---

## 5. Platform-Agnostic Targets & Runners

The same `app.New(cfg)` runtime, container, provider registration, plugin hooks, and `AppPhase` lifecycle power web, terminal/CLI, background services, desktop, native, mobile, and IoT applications. Only the active `Runner` changes:

| Target | Constant | Typical Runner |
| :--- | :--- | :--- |
| Web HTTP | `app.TargetWeb` | `a.DefaultHTTPRunner()` |
| Terminal / CLI | `app.TargetCLI` | `appterm.Kernel.NewRunner()` or `app.RunnerFor(app.TargetCLI, ...)` |
| Service / Daemon | `app.TargetService` | `a.DefaultHTTPRunner()` or custom service loop |
| Background Worker | `app.TargetWorker` | `a.AddWorker(...)` with worker runner |
| Desktop / Native / Mobile / IoT | `app.TargetDesktop`, `app.TargetNative`, `app.TargetMobile`, `app.TargetIoT` | `app.RunnerFor(target, name, fn)` |

```go
a := app.New(app.Config{
    Name:   "my-cli",
    Target: string(app.TargetCLI),
})
a.UseRunner(app.RunnerFor(app.TargetCLI, "my-cli", func(ctx context.Context, reg service.Registry) error {
    // Execute terminal commands or TUI views via pkg.krewire.com/go/app/term
    return nil
}))
```

Note that `APP_KEY` enforcement applies to `app.TargetWeb` applications (for sessions and CSRF protection), while CLI and read-only service targets run without requiring session secrets.

---

## 6. Runtime Adapter Boundaries

Use standalone library packages directly when you only need a single capability, and compose them through `pkg.krewire.com/go/app/*` when building a full application:

- **View presentation:** `github.com/krewire/ui` provides `.kiw` parsing, JIT CSS, and component primitives; `pkg.krewire.com/go/app/view` integrates them with the application view lifecycle and SSR registry.
- **Terminal / CLI:** `github.com/krewire/ui/tui` provides terminal routing, prompts, and full-screen widgets; `pkg.krewire.com/go/app/term` adapts them to the application kernel and runner contract.
- **Project scaffolding:** Run `krew new`, `krew init`, and `krew make` from the `krew` developer CLI to generate new applications and domain slices.
