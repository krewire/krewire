---
title: "View Multi-Engine, Adapter SSR & AppPhase"
description: "Panduan rendering view .kiw, .go, .md, .vue, .jsx, .tsx, .astro, .svelte, .blade.php, dan Livewire dengan adapter SSR pluggable serta pelacakan siklus hidup AppPhase."
date: "2026-12-26"
---

# View Multi-Engine, Adapter SSR & AppPhase

Aplikasi berbasis `pkg.krewire.com/go/app` memisahkan logika domain dari mesin rendering melalui kontrak **View & Renderer** yang agnostik terhadap frontend (`app.View`, `app.Renderer`, `app.RendererRegistry`) serta state machine **AppPhase** yang deterministik.

---

## 1. Engine View yang Didukung

`app.DetectViewEngine(name)` mendeteksi mesin rendering secara otomatis dari ekstensi berkas template atau komponen, dan `app.RegisterDefaultRenderers(reg, fsys)` mendaftarkan adapter bawaan untuk seluruh engine:

| Engine ID | Ekstensi | Adapter | Mode Rendering Default |
| :--- | :--- | :--- | :--- |
| `kiw` | `.kiw` | `app.KiwRenderer` | Server-side HTML native dengan injeksi token CSRF otomatis |
| `go` | `.go` | `app.GoUIRenderer` | Tree komponen Go deklaratif (`github.com/krewire/ui/web/node`) |
| `md` | `.md`, `.markdown` | `app.MarkdownRenderer` | Rendering Markdown-ke-HTML ter-sanitasi (`pkg.krewire.com/go/web/markdown`) |
| `tui` | `.tui`, `.term` | `app.TUIRenderer` | Rendering layar terminal dan output perintah (`github.com/krewire/ui/tui`) |
| `vue` | `.vue` | `app.IslandRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="vue">` |
| `jsx` | `.jsx` | `app.IslandRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="jsx">` |
| `tsx` | `.tsx` | `app.IslandRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="tsx">` |
| `astro` | `.astro` | `app.IslandRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="astro">` |
| `svelte` | `.svelte` | `app.IslandRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="svelte">` |
| `blade` | `.blade.php` | `app.BladeRenderer` | Adapter SSR bila terpasang, atau envelope `<krewire-island data-engine="blade">` |
| `livewire` | `.livewire.php`, `.livewire.blade.php` | `app.LivewireRenderer` | Adapter SSR bila terpasang, atau envelope Livewire `wire:id` / `wire:snapshot` |

---

## 2. Siklus Hidup View & Strategi Refresh

Go (`pkg.krewire.com/go/app/view`) dan TypeScript (`@krewire/ui/runtime`) berbagi enam fase siklus hidup dan tiga mode refresh yang sama:

- **Fase siklus hidup:** `mount` → `boot` → `hydrate` → `before_update` → `on_update` → `after_update`
- **Mode refresh:** `full` (navigasi penuh SSR), `partial` (pembaruan fragmen/island), `stream` (pembaruan progresif/streaming)

```go
return c.Render(res, req, app.View{
    Name:     "pages/Dashboard.tsx",
    Props:    map[string]any{"user": "Ada"},
    Refresh:  app.RefreshPartial,
    Fragment: "main-slot",
})
```

---

## 3. Adapter Server-Side Rendering (SSR)

### 3.1 Konfigurasi Otomatis (`krewire.yaml` / `ENV`)

Atur `ssr_endpoint` (atau `SSR_ENDPOINT`) untuk memasang `app.HTTPSSRAdapter` secara otomatis saat `app.New(cfg)` dan `WithViews(...)` tanpa memengaruhi engine native (`.kiw`, `.go`, `.md`):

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

Variabel lingkungan mengikuti presedensi 12-Factor (`Struct Defaults < YAML < ENV`):

```bash
SSR_ENDPOINT=http://127.0.0.1:13714/render
SSR_ENGINES=vue,tsx,blade,livewire
SSR_TIMEOUT=5s
```

### 3.2 Pemasangan Programatik (`HTTPSSRAdapter` & `CommandSSRAdapter`)

```go
// Opsi A: Worker SSR HTTP eksternal (Node/Bun/Deno/PHP/Octane)
httpSSR := app.NewHTTPSSRAdapter("http://127.0.0.1:13714/render")
a.Renderers().AttachSSR(httpSSR.Render, "vue", "jsx", "tsx", "astro", "svelte")

// Opsi B: Eksekusi biner langsung (tanpa shell)
cmdSSR := app.NewCommandSSRAdapter("php", "scripts/ssr-render.php")
a.Renderers().AttachSSR(cmdSSR.Render, "blade", "livewire")
```

Kedua adapter menerapkan batas waktu eksekusi (`DefaultSSRTimeout = 5s`) dan batas ukuran respons (`DefaultSSRMaxBytes = 4 MiB`), serta menerima respons JSON (`SSRResponse`) maupun HTML mentah (`text/html`).

---

## 4. Fase Siklus Hidup Aplikasi (`AppPhase`)

Setiap `app.Application` menyediakan status runtime yang deterministik dan thread-safe melalui `a.Phase()` serta hook `a.OnPhaseChange(fn)`:

```text
created → before_boot → migrating → registering → booting → starting → ready → draining → stopping → stopped
```

```go
a.OnPhaseChange(func(prev, next app.AppPhase) {
    a.Log().Info("phase changed", "from", prev, "to", next)
})
```

---

## 5. Target & Runner Agnostik Platform

Runtime `app.New(cfg)`, container, registrasi provider, hook plugin, dan siklus hidup `AppPhase` yang sama dapat menjalankan aplikasi web, terminal/CLI, layanan latar belakang, desktop, native, mobile, hingga IoT. Hanya `Runner` aktif yang berbeda:

| Target | Konstanta | Runner Umum |
| :--- | :--- | :--- |
| Web HTTP | `app.TargetWeb` | `a.DefaultHTTPRunner()` |
| Terminal / CLI | `app.TargetCLI` | `appterm.Kernel.NewRunner()` atau `app.RunnerFor(app.TargetCLI, ...)` |
| Layanan / Daemon | `app.TargetService` | `a.DefaultHTTPRunner()` atau loop layanan kustom |
| Worker Latar Belakang | `app.TargetWorker` | `a.AddWorker(...)` dengan worker runner |
| Desktop / Native / Mobile / IoT | `app.TargetDesktop`, `app.TargetNative`, `app.TargetMobile`, `app.TargetIoT` | `app.RunnerFor(target, name, fn)` |

```go
a := app.New(app.Config{
    Name:   "my-cli",
    Target: string(app.TargetCLI),
})
a.UseRunner(app.RunnerFor(app.TargetCLI, "my-cli", func(ctx context.Context, reg service.Registry) error {
    // Jalankan perintah terminal atau view TUI melalui pkg.krewire.com/go/app/term
    return nil
}))
```

Kewajiban `APP_KEY` berlaku untuk aplikasi `app.TargetWeb` (untuk sesi dan proteksi CSRF), sedangkan target CLI dan layanan read-only dapat berjalan tanpa rahasia sesi.

---

## 6. Batas Adapter Runtime

Gunakan paket pustaka mandiri secara langsung bila Anda hanya memerlukan satu kapabilitas, dan komposisikan melalui `pkg.krewire.com/go/app/*` saat membangun aplikasi penuh:

- **Presentasi view:** `github.com/krewire/ui` menyediakan parsing `.kiw`, JIT CSS, dan primitif komponen; `pkg.krewire.com/go/app/view` mengintegrasikannya dengan siklus hidup view dan registri SSR aplikasi.
- **Terminal / CLI:** `github.com/krewire/ui/tui` menyediakan routing terminal, prompt, dan widget layar penuh; `pkg.krewire.com/go/app/term` mengadaptasinya ke kontrak kernel dan runner aplikasi.
- **Scaffolding proyek:** Jalankan `krew new`, `krew init`, dan `krew make` melalui CLI pengembang `krew` untuk membuat aplikasi dan modul domain baru.
