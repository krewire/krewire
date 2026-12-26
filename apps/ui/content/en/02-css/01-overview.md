---
title: "Overview & Compiler"
description: "Compile, purge, and resolve KrewireCSS utilities programmatically in Go using github.com/krewire/ui/css."
date: "2026-12-27"
---

# Overview & Compiler

Import path: `github.com/krewire/ui/css`

KrewireCSS is a zero-CGO CSS engine that scans templates and Go source files, generates only the utilities your project uses, and bundles design tokens, resets, keyframes, and semantic component styles into a single stylesheet.

---

## Quick Start

```go
package main

import (
	"fmt"
	"log"

	"github.com/krewire/ui/css"
)

func main() {
	sheet, err := css.CompileDir("./views")
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(sheet)
}
```

When building with `krew build`, KrewireCSS compiles and content-hashes the stylesheet automatically.

---

## Exported API

| Function / Type | Purpose |
| --- | --- |
| `css.Compile(root, opts...)` | Scans a project directory and returns the compiled stylesheet. |
| `css.CompileDir(dir, opts...)` | Alias for directory compilation returning CSS string and error. |
| `css.CompileClasses(classes, opts...)` | Generates CSS directly from an explicit slice of class names. |
| `css.NewCompiler(opts...)` | Creates a reusable `*Compiler` (`GenerateCSS`, `CompileDir`, `CompileSource`). |
| `css.PurgeCSS(sheet, used)` | Strips unused selectors from a compiled CSS string. |
| `css.ResolveJITUtility(cls, prefix)` | Resolves a single utility, opacity modifier, or arbitrary value into a CSS rule. |
| `css.DetectMissingClasses(classes, sheet)` | Reports classes missing from a compiled stylesheet. |

### Compiler Options

- `css.WithAllSemantic(true)` — includes all semantic component classes even when not directly scanned.
- `css.WithPrefix("kui-")` — adds an optional class prefix for embedded widgets or multi-framework pages.
