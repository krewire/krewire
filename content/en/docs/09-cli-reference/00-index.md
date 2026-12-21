---
title: "CLI Reference"
description: "Comprehensive guide to the krew CLI: architecture, global flags, environment variables, exit codes, and everyday developer workflows."
date: "2026-10-08"
---

# CLI Reference

The **`krew`** CLI is the unified entry point for the entire Krewire ecosystem. It drives all eight project kinds (`app`, `cli`, `site`, `book`, `worker`, `service`, `gateway`, `infra`) behind one binary and one configuration file (**zero-configuration conventions**).

`krew` dogfoods Krewire's own `tui` and `tui/term` libraries, ensuring zero external dependencies, near-instant startup times (<2ms), and consistent POSIX exit code discipline.

---

## What is in this Chapter?

<div class="overview-grid">

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.1</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/commands">Command Catalog <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Detailed documentation of every <code>krew</code> command: flags, usage syntax, supported workloads, and execution behavior.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.2</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/configuration">Configuration Schema (zero-configuration conventions) <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Comprehensive specification of the <code>zero-configuration conventions</code> schema: project metadata, build targets, dev server ports, and workload-specific blocks.
    </p>
  </div>

  <div class="chapter-card">
    <div class="chapter-card-head">
      <span class="chapter-card-num">9.3</span>
      <h3 class="chapter-card-title">
        <a href="/cli-reference/scripting">Task Automation &amp; Scripting <span class="arrow">→</span></a>
      </h3>
    </div>
    <p class="chapter-card-desc">
      Define custom pipeline tasks, test scripts, and build chains directly in <code>zero-configuration conventions</code> with cross-platform argument forwarding.
    </p>
  </div>

</div>

---

## Global Options & Environment Variables

Every `krew` command respects the following global flags and environment variable overrides:

| Flag / Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--help`, `-h` | Boolean | `false` | Display command usage and flag descriptions. |
| `--verbose`, `-v` | Boolean | `false` | Verbose test output; accepted by `krew test` only (not a global flag). |
| `--addr` | String | `:8080` | Listen address for `krew serve` and `krew dev`. |
| `KIW_ENV` | String | `local` | Active runtime environment (`local`, `production`, `testing`). |
| `KIW_DEBUG` | Flag | `false` | Enable debug mode (`1`, `true`, or `yes`). |
| `NO_COLOR` | Flag | `false` | Disable ANSI color sequences in accordance with the `NO_COLOR` standard. |

---

## POSIX Exit Code Contract

`krew` adheres to strict exit code standards across all commands (`errs`):

| Exit Code | Constant | Meaning |
| :---: | :--- | :--- |
| **`0`** | `ExitCodeSuccess` | Command completed successfully with zero errors. |
| **`1`** | `ExitCodeFailure` | General operational or execution failure (build failed, tests failed, runtime error). |
| **`2`** | `ExitCodeUsage` | Command-line syntax error (invalid flag, missing required argument, unknown command). |
