---
title: "Mode Output"
description: "Flag output CLI universal (--colored, --plain, --ui, --json, --agent, --compact), aturan prioritas, dan helper JSON deterministik."
date: "2026-12-27"
---

# Mode Output

Jalur impor: `github.com/krewire/ui/tui/core` (juga diekspor ulang dari `github.com/krewire/ui/tui`)

Mode output CLI universal didefinisikan di `github.com/krewire/ui/tui/core` dan dipakai bersama oleh `pkg.krewire.com/go/app/term` serta `krew`.

---

## Mode yang Tersedia

| Flag | Konstanta | Nilai | Perilaku |
| --- | --- | --- | --- |
| `--colored` | `ModeColored` | `"colored"` | Output ANSI/Unicode berwarna standar. |
| `--plain` | `ModePlain` | `"plain"` | Teks polos tanpa escape ANSI maupun garis kotak. |
| `--ui` | `ModeUI` | `"ui"` | Mode antarmuka terminal interaktif layar penuh. |
| `--json` | `ModeJSON` | `"json"` | JSON berindentasi deterministik ke stdout. |
| `--agent` | `ModeAgent` | `"agent"` | Output ringkas deterministik untuk agen otomatis. |
| `--compact` | `ModeCompact` | `"compact"` | Output padat minim noise untuk manusia maupun alat otomatis. |

Saat beberapa flag dipakai bersamaan, `ResolveOutputMode` menggunakan urutan prioritas:

```text
json > compact > agent > ui > plain > colored
```

---

## Pratinjau Mode Output Langsung

Beralih di antara 6 mode output universal untuk membandingkan hasil render perintah yang sama:

<div class="card" data="{ mode: 'colored' }">
<div class="card-body">
<div class="flex flex-wrap gap-1.5">
<button type="button" class="btn btn-sm" :class="mode === 'colored' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'colored'">--colored</button>
<button type="button" class="btn btn-sm" :class="mode === 'plain' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'plain'">--plain</button>
<button type="button" class="btn btn-sm" :class="mode === 'ui' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'ui'">--ui</button>
<button type="button" class="btn btn-sm" :class="mode === 'json' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'json'">--json</button>
<button type="button" class="btn btn-sm" :class="mode === 'agent' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'agent'">--agent</button>
<button type="button" class="btn btn-sm" :class="mode === 'compact' ? 'btn-primary' : 'btn-outline'" on:click="mode = 'compact'">--compact</button>
</div>
<div class="code-block-wrapper m-0" show="mode === 'colored'"><pre><code> <span class="text-info opacity-75">╭──────────────────╮</span>
 <span class="text-info opacity-75">│</span> <span class="text-primary font-bold">◈</span> <span class="text-info font-bold">Service Status</span> <span class="text-info opacity-75">│</span>
 <span class="text-info opacity-75">╰──────────────────╯</span>
 <span class="text-success font-bold">✓</span> <span class="font-bold">api</span>     <span class="text-success font-bold">[UP]</span>       latency=12ms
 <span class="text-warning font-bold">▲</span> <span class="font-bold">worker</span>  <span class="text-warning font-bold">[WARN]</span>     queue=18
 <span class="text-error font-bold">✖</span> <span class="font-bold">cache</span>   <span class="text-error font-bold">[DEGRADED]</span> hit_rate=61%</code></pre></div>
<div class="code-block-wrapper m-0" show="mode === 'plain'"><pre><code>Service Status
api     UP        latency=12ms
worker  WARN      queue=18
cache   DEGRADED  hit_rate=61%</code></pre></div>
<div class="code-block-wrapper m-0" show="mode === 'ui'"><pre><code> <span class="text-info opacity-75">╭─</span> <span class="text-primary font-bold">Service Monitor</span> <span class="text-info opacity-75">────────────────────────────────────╮</span>
 <span class="text-info opacity-75">│</span> <span class="font-bold">api</span>     <span class="text-success font-bold">━━━━━━━━━━━━</span>  <span class="text-success font-bold">UP</span>       12ms                  <span class="text-info opacity-75">│</span>
 <span class="text-info opacity-75">│</span> <span class="font-bold">worker</span>  <span class="text-warning font-bold">━━━━━━━━</span><span class="opacity-40">────</span>  <span class="text-warning font-bold">WARN</span>     queue=18              <span class="text-info opacity-75">│</span>
 <span class="text-info opacity-75">│</span> <span class="font-bold">cache</span>   <span class="text-error font-bold">━━━━━━</span><span class="opacity-40">──────</span>  <span class="text-error font-bold">DEGRADED</span> 61%                   <span class="text-info opacity-75">│</span>
 <span class="text-info opacity-75">│</span> <span class="opacity-70">[↑/↓] Pilih   [r] Muat ulang   [q] Keluar</span>            <span class="text-info opacity-75">│</span>
 <span class="text-info opacity-75">╰──────────────────────────────────────────────────────╯</span></code></pre></div>
<div class="code-block-wrapper m-0" show="mode === 'json'"><pre><code>{
  "ok": true,
  "data": {
    "services": [
      { "name": "api", "status": "up", "latency_ms": 12 },
      { "name": "worker", "status": "warn", "queue": 18 },
      { "name": "cache", "status": "degraded", "hit_rate": 61 }
    ]
  }
}</code></pre></div>
<div class="code-block-wrapper m-0" show="mode === 'agent'"><pre><code>OK services=3 warn=1 degraded=1
api=up latency_ms=12
worker=warn queue=18
cache=degraded hit_rate=61</code></pre></div>
<div class="code-block-wrapper m-0" show="mode === 'compact'"><pre><code>api=up(12ms) · worker=warn(q=18) · cache=degraded(61%)</code></pre></div>
</div>
</div>

---

## Mendaftarkan & Menyelesaikan Flag

```go
fs := flag.NewFlagSet("status", flag.ContinueOnError)
tui.RegisterOutputFlags(fs)
_ = fs.Parse(args)

mode := tui.ResolveOutputMode(fs)
tui.SetActiveOutputMode(mode)

current := tui.ActiveOutputMode()
```

`RegisterOutputFlags` melewati flag yang sudah terdaftar pada `fs`, sehingga aman dipanggil bersama flag kustom.

---

## Output JSON Terstruktur

Pisahkan data terstruktur di `os.Stdout` dan diagnostik di `os.Stderr` menggunakan `Result`, `ResultOK`, `ResultErr`, `RenderJSON`, dan `WriteJSON`:

```go
type Result struct {
	OK    bool   `json:"ok"`
	Data  any    `json:"data,omitempty"`
	Error string `json:"error,omitempty"`
}

_ = tui.WriteJSON(os.Stdout, tui.ResultOK(map[string]any{
	"service": "api",
	"healthy": true,
}))

_ = tui.WriteJSON(os.Stdout, tui.ResultErr("connection refused"))
```
