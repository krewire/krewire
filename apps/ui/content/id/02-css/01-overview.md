---
title: "Ringkasan & Kompilator"
description: "Kompilasi, purge, dan resolusi utilitas KrewireCSS secara programatis di Go menggunakan github.com/krewire/ui/css."
date: "2026-12-27"
---

# Ringkasan & Kompilator

Jalur impor: `github.com/krewire/ui/css`

KrewireCSS adalah mesin CSS tanpa CGO yang memindai template dan sumber Go, menghasilkan hanya utilitas yang dipakai, lalu membundel token desain, reset, keyframe, dan kelas komponen semantik menjadi satu stylesheet.

---

## Mulai Cepat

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

Saat dibangun lewat `krew build`, KrewireCSS otomatis dikompilasi dan diberi content-hash.

---

## API yang Diekspor

| Fungsi / Tipe | Fungsi |
| --- | --- |
| `css.Compile(root, opts...)` | Memindai direktori proyek dan mengembalikan stylesheet terkompilasi. |
| `css.CompileDir(dir, opts...)` | Alias kompilasi direktori yang mengembalikan string CSS dan error. |
| `css.CompileClasses(classes, opts...)` | Menghasilkan CSS langsung dari daftar nama kelas eksplisit. |
| `css.NewCompiler(opts...)` | Membuat `*Compiler` yang dapat digunakan ulang (`GenerateCSS`, `CompileDir`, `CompileSource`). |
| `css.PurgeCSS(sheet, used)` | Menghapus selector yang tidak terpakai dari string CSS. |
| `css.ResolveJITUtility(cls, prefix)` | Meresolusi satu utilitas, modifier opasitas, atau nilai arbitrer menjadi aturan CSS. |
| `css.DetectMissingClasses(classes, sheet)` | Melaporkan kelas yang belum ada di stylesheet terkompilasi. |

### Opsi Kompilator

- `css.WithAllSemantic(true)` — menyertakan semua kelas komponen semantik meskipun tidak terdeteksi langsung.
- `css.WithPrefix("kui-")` — menambahkan prefix opsional untuk widget tersemat atau halaman multi-framework.
