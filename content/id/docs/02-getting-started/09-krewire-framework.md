---
title: "Membangun Aplikasi dengan Krewire Framework"
description: "Panduan lengkap membangun aplikasi Go yang modular dan bebas vendor lock-in menggunakan Krewire Framework, krewire.Module, ORM, dan .kiw UI."
date: "2026-12-18"
---

# Membangun Aplikasi dengan Krewire Framework

**Krewire Framework** (`github.com/krewire/krewire`) adalah framework aplikasi komposit di ekosistem Krewire. Framework ini menyatukan Krewire Libraries (`pkg.krewire.com/go/*`), `.kiw` UI, TUI, dan BDD testing ke dalam satu lifecycle aplikasi yang utuh tanpa *vendor lock-in*.

---

## 1. Membuat Aplikasi Baru

Buat proyek baru dan hasilkan *vertical slice* domain pertama Anda menggunakan `krew`:

```bash
krew new myapp
cd myapp
krew make module orders
```

Aplikasi Anda mengikuti struktur standar **Pragmatic Modular Monolith**:

```text
myapp/
├── main.go                  # Entrypoint minimal: boot dan jalankan Krewire Framework
├── config/                  # Konfigurasi runtime bertipe
├── app/
│   ├── app.go               # Registrasi modul dan middleware bersama
│   └── modules/
│       └── orders/          # Vertical slice domain yang kohesif (krewire.Module)
│           ├── module.go
│           ├── model.go
│           ├── store.go
│           ├── service.go
│           ├── handler.go
│           └── orders_test.go
├── database/
│   └── migrations/          # Migrasi skema SQL / ORM
└── web/                     # Layout, halaman, komponen .kiw, dan aset publik
```

---

## 2. Mengimplementasikan `krewire.Module`

Setiap fitur di bawah `app/modules/<fitur>/` mengimplementasikan `krewire.Module` (`Name`, `Register`, `Boot`, `Shutdown`). Simpan logika bisnis di `Service` yang bergantung pada interface `Store` agar driver database atau layanan eksternal bisa ditukar kapan saja:

```go
package orders

import (
	"context"

	"github.com/krewire/krewire"
)

type Module struct {
	service *Service
	handler *Handler
}

func NewModule() *Module {
	st := NewMemoryStore()
	svc := NewService(st)
	return &Module{
		service: svc,
		handler: NewHandler(svc),
	}
}

func (m *Module) Name() string { return "orders" }

func (m *Module) Register(app *krewire.Application) error {
	m.handler.RegisterRoutes(app)
	return nil
}

func (m *Module) Boot(_ context.Context, _ *krewire.Application) error { return nil }
func (m *Module) Shutdown(_ context.Context) error                    { return nil }
```

---

## 3. Merangkai Composition Root Aplikasi

Di `app/app.go` (dan `main.go`), inisialisasi `krewire.New`, daftarkan modul-modul fitur, jalankan `Boot`, dan mulai server dengan *graceful shutdown*:

```go
package main

import (
	"context"
	"log"
	"os/signal"
	"syscall"

	"github.com/krewire/krewire"
	"myapp/app/modules/orders"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	fw := krewire.New(krewire.Config{
		Name: "myapp",
		Addr: ":8080",
	})

	fw.RegisterModule(orders.NewModule())
	if err := fw.Boot(ctx); err != nil {
		log.Fatal(err)
	}
	if err := fw.Run(ctx); err != nil {
		log.Fatal(err)
	}
}
```

---

## 4. Menambahkan Persistensi dan `.kiw` UI

Saat Anda siap menambahkan penyimpanan persisten atau tampilan server-rendered:

1. **Database (`pkg.krewire.com/go/data/orm` + `pkg.krewire.com/go/data/sqlite`)**: Buka koneksi SQLite atau Postgres terisolasi melalui `sqlite.Open("/data/app.db")` dan inject `*orm.DB` ke dalam `Store` modul Anda.
2. **Tampilan (`web/layouts/` & `web/pages/`)**: Tulis template `.kiw` dan render dari handler modul Anda menggunakan `pkg.krewire.com/go/ui/kiw` dan `pkg.krewire.com/go/ui/styles`.

---

## 5. Menguji dan Build untuk Produksi

Jalankan quality gate standar Krewire dari root proyek Anda:

```bash
gofmt -l .
go vet ./...
krew test
CGO_ENABLED=0 go build -o bin/myapp .
```

Binary yang dihasilkan adalah satu executable statis bebas CGO yang siap dijalankan di bare metal, Docker, maupun [Krewire Cloud](https://cloud.krewire.com).
