---
title: "Output Modes"
description: "Universal CLI output flags (--colored, --plain, --ui, --json, --agent, --compact), precedence rules, and deterministic JSON output helpers."
date: "2026-12-27"
---

# Output Modes

Import path: `github.com/krewire/ui/tui/core` (also re-exported from `github.com/krewire/ui/tui`)

Universal CLI output modes are defined in `github.com/krewire/ui/tui/core` and reused across `pkg.krewire.com/go/app/term` and `krew`.

---

## Available Modes

| Flag | Constant | Value | Behavior |
| --- | --- | --- | --- |
| `--colored` | `ModeColored` | `"colored"` | Default styled ANSI/Unicode terminal output. |
| `--plain` | `ModePlain` | `"plain"` | Unstyled plain text without ANSI escapes or box borders. |
| `--ui` | `ModeUI` | `"ui"` | Full-screen interactive terminal UI mode. |
| `--json` | `ModeJSON` | `"json"` | Deterministic indented JSON on stdout. |
| `--agent` | `ModeAgent` | `"agent"` | Compact deterministic output tailored for automated agents. |
| `--compact` | `ModeCompact` | `"compact"` | Concise, low-noise output readable by both humans and automated tools. |

When multiple flags are passed together, `ResolveOutputMode` applies this precedence:

```text
json > compact > agent > ui > plain > colored
```

---

## Live Output Mode Preview

Switch between the 6 universal output modes to compare how the same command renders:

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
 <span class="text-info opacity-75">│</span> <span class="opacity-70">[↑/↓] Select   [r] Refresh   [q] Quit</span>                <span class="text-info opacity-75">│</span>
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

## Registering & Resolving Flags

```go
fs := flag.NewFlagSet("status", flag.ContinueOnError)
tui.RegisterOutputFlags(fs)
_ = fs.Parse(args)

mode := tui.ResolveOutputMode(fs)
tui.SetActiveOutputMode(mode)

// Anywhere inside the command handler:
current := tui.ActiveOutputMode()
```

`RegisterOutputFlags` skips flags that are already registered on `fs`, so commands can safely call it alongside custom flags.

---

## Structured JSON Output

Keep structured data on `os.Stdout` and diagnostics on `os.Stderr` using `Result`, `ResultOK`, `ResultErr`, `RenderJSON`, and `WriteJSON`:

```go
type Result struct {
	OK    bool   `json:"ok"`
	Data  any    `json:"data,omitempty"`
	Error string `json:"error,omitempty"`
}

// Success payload
_ = tui.WriteJSON(os.Stdout, tui.ResultOK(map[string]any{
	"service": "api",
	"healthy": true,
}))

// Error payload
_ = tui.WriteJSON(os.Stdout, tui.ResultErr("connection refused"))
```

`RenderJSON` returns deterministic indented JSON bytes suitable for snapshots and machine parsing.
