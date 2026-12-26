---
title: "Bangun Aplikasi Fullstack dalam 15 Menit"
description: "Bangun aplikasi task manager dengan krew new --app, SQLite melalui Krewire ORM dan migrasi, view .kiw dengan komponen Krewire UI, form tervalidasi dengan proteksi CSRF, dan satu binary produksi."
date: "2026-12-22"
---

# Bangun Aplikasi Fullstack dalam 15 Menit

<nav class="track-crumbs" aria-label="Jalur pemula">
<span class="track-crumbs-label">Jalur pemula</span>
<ol>
<li><a href="/id/">Pilih jalur</a></li>
<li><a href="/id/getting-started">Memulai</a></li>
<li><a href="/id/getting-started/quickstart">1 · Quickstart</a></li>
<li aria-current="step"><span>2 · Aplikasi fullstack</span></li>
<li><a href="/id/getting-started/dsl">3 · DSL .kiw</a></li>
</ol>
</nav>

Anda akan membangun **todo-app**, aplikasi pengelola tugas dengan SQLite, validasi di sisi server, proteksi CSRF di setiap form, view `.kiw` dengan komponen Krewire UI, dan satu binary siap deploy.

<div class="overview-grid">

  <div class="chapter-card">
    <p class="chapter-card-desc"><b>Waktu:</b> sekitar 15 menit.<br><b>Kebutuhan:</b> Go 1.27.3+, <code>krew</code> (lihat <a href="/id/getting-started/quickstart">Quickstart</a>), dan koneksi jaringan untuk <code>go get</code>.<br><b>Yang dipelajari:</b> <code>krew new --app</code>, <code>krew make</code>, <code>orm/repository</code>, migrasi, view <code>.kiw</code>, controller, <code>validation</code>, proteksi CSRF otomatis, dan <code>krew build</code>.</p>
  </div>

</div>

---

## Langkah 1: Scaffold Aplikasi

```bash
krew new todo-app --app
cd todo-app
```

Berikut struktur akhir proyek yang akan Anda bangun pada langkah-langkah berikutnya:

```text
todo-app/
├── main.go                           # bootstrap aplikasi, route, dan startup server
├── krewire.yaml                      # konfigurasi proyek
├── .env                              # variabel lingkungan (DATABASE_URL, PORT)
├── migrations/                       # migrasi SQL bertimestamp
│   └── embed.go
├── views/
│   └── tasks/
│       └── index.kiw                 # template papan tugas
└── app/
    └── modules/
        └── tasks/
            ├── entity.go             # struct domain murni TaskEntity
            ├── model.go              # struct model Task & ToEntity()
            ├── dto.go                # TaskDTO, request Create/Update & konversi
            ├── repository.go         # query database melalui Krewire ORM
            └── controller.go         # handler HTTP dan render view
```

Jalankan scaffold sekali untuk memastikan lingkungan siap:

```bash
krew dev
```

Buka <http://localhost:8080>, lalu hentikan server dengan `Ctrl+C`.

---

## Langkah 2: Model, Repository, dan Migrasi

### 2.1 Tambahkan driver SQLite

```bash
go get modernc.org/sqlite@latest
```

### 2.2 Scaffold modul domain

Buat model, repository, dan migrasi SQL dalam satu perintah:

```bash
krew make resource Task
```

Perintah ini membuat `app/modules/tasks/entity.go`, `app/modules/tasks/model.go`, `app/modules/tasks/dto.go`, `app/modules/tasks/repository.go`, dan file migrasi bertimestamp.

Perbarui `app/modules/tasks/model.go`:

```go
package tasks

import "time"

type Task struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Done      bool      `json:"done"`
	CreatedAt time.Time `json:"created_at"`
}
```

Perbarui `app/modules/tasks/repository.go`:

```go
package tasks

import (
	"pkg.krewire.com/go/data"
	"pkg.krewire.com/go/data/repository"
)

const tasksTable = "tasks"

type Repository struct {
	*repository.BaseRepository[Task]
}

func NewRepository(db *data.DB) *Repository {
	return &Repository{
		BaseRepository: repository.New[Task](db, tasksTable),
	}
}
```

### 2.3 Tulis migrasi

Lengkapi file `migrations/<timestamp>_create_tasks.sql` yang dihasilkan:

```sql
-- +up
CREATE TABLE IF NOT EXISTS tasks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT     NOT NULL,
  done       INTEGER  NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL
);

-- +down
DROP TABLE IF EXISTS tasks;
```

Sematkan direktori migrasi dengan `migrations/embed.go`:

```go
package migrations

import "embed"

//go:embed *.sql
var Files embed.FS
```

### 2.4 Konfigurasi `.env`

Atur `DATABASE_URL` di `.env`:

```env
DATABASE_URL=sqlite://./todo.db
PORT=8080
```

Kelola perubahan skema dengan `krew`:

```bash
krew make migration add_due_date   # buat file migrasi baru bertimestamp
krew migrate up                    # jalankan migrasi yang belum diterapkan
krew migrate status                # lihat migrasi yang sudah dan belum diterapkan
krew migrate down                  # rollback migrasi terakhir (alias: rollback)
krew migrate reset                 # rollback semua migrasi yang telah diterapkan
krew migrate refresh               # rollback semua lalu jalankan ulang migrasi
krew migrate fresh                 # hapus semua migrasi lalu jalankan ulang dari awal
krew migrate redo                  # rollback lalu terapkan ulang migrasi terakhir
```

---

## Langkah 3: Tambahkan Query Domain

Tambahkan query khusus tugas pada `app/modules/tasks/repository.go`:

```go
func (r *Repository) List(ctx context.Context) ([]*Task, error) {
	return r.FindWhere(ctx, func(q *data.Query) *data.Query {
		return q.OrderBy("done", "ASC").OrderBy("id", "DESC")
	})
}

func (r *Repository) Toggle(ctx context.Context, id int64) error {
	t, err := r.FindByID(ctx, id)
	if err != nil {
		return err
	}
	t.Done = !t.Done
	return r.Update(ctx, t)
}
```

---

## Langkah 4: Buat View `.kiw`

Buat `views/tasks/index.kiw`:

```html
<main class="board">
  <header class="board-head">
    <h1>{title}</h1>
    <Badge variant="primary" text={summary} />
  </header>

  <if={error}>
    <Alert variant="error" title="Task not saved" message={error} />
  </if>

  <form method="post" action="/tasks" class="task-form">
    <Input name="title" id="title" label="Tugas baru" placeholder="Tulis catatan rilis" value={draft} />
    <Button type="submit" variant="primary" text="Tambah tugas" />
  </form>

  <ul class="task-list">
    <if={tasks}>
      <for task in={tasks}>
        <li class="task-row">
          <form method="post" action="/tasks/{task.ID}/toggle">
            <button type="submit" class="task-check" aria-label="Ubah status tugas"><if={task.Done}>✓<else>○</if></button>
          </form>
          <span class="task-title">{task.Title}</span>
          <if={task.Done}><Badge variant="success" size="sm" text="selesai" /></if>
          <form method="post" action="/tasks/{task.ID}/delete">
            <Button type="submit" variant="ghost" size="sm" text="Hapus" />
          </form>
        </li>
      </for>
    <else>
      <li class="task-empty">Belum ada tugas. Tambahkan tugas pertama Anda di atas.</li>
    </if>
  </ul>

  <Card title="Cara kerja halaman ini" variant="default">
    <p>GET /tasks mengambil data dari SQLite lalu merender view ini. Setiap form dikirim ke aksi controller yang tervalidasi.</p>
  </Card>
</main>

<style>
.board { max-width: 40rem; margin: 0 auto; padding: 2rem 1rem; display: grid; gap: 1.25rem; }
.board-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.board-head h1 { margin: 0; font-size: 1.75rem; }
.task-form { display: grid; gap: 0.75rem; justify-items: start; }
.task-form .field-group { width: 100%; }
.task-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
.task-row { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem 0.8rem; border: 2px solid var(--border, #0B1F3B); border-radius: 10px; }
.task-row form { margin: 0; }
.task-title { flex: 1; }
.task-check { width: 2rem; height: 2rem; border-radius: 50%; border: 2px solid var(--border, #0B1F3B); background: transparent; color: inherit; cursor: pointer; font-weight: 800; }
.task-empty { opacity: 0.7; padding: 0.6rem 0; }
</style>
```

- `{title}`, `{summary}`, `{token}`, dan `{draft}` membaca field yang diekspor pada data view (`Title`, `Summary`, `Token`, `Draft`).
- `<if={tasks}> … <for task in={tasks}> … </for> <else> … </if>` melakukan iterasi atas daftar tugas dan menampilkan kondisi kosong saat belum ada data.
- Oper data request ke komponen Krewire UI melalui props (`text={summary}`, `value={draft}`, `message={error}`). Lihat semua komponen di [katalog UI](/id/ui/components).

---

## Langkah 5: Controller, Validasi, CSRF, dan Wiring Aplikasi

### 5.1 Buat controller

Buat `app/modules/tasks/controller.go`:

```go
package tasks

import (
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"pkg.krewire.com/go/security/validation"
	"pkg.krewire.com/go/web/router"
	web "pkg.krewire.com/go/web/server"
)

type Controller struct {
	web.BaseController
	repo *Repository
}

func NewController(repo *Repository) *Controller {
	return &Controller{repo: repo}
}

func (c *Controller) Register(r *router.Router) {
	r.Get("/", c.Index)
	r.Post("/", c.Create)
	r.Post("/{id}/toggle", c.Toggle)
	r.Post("/{id}/delete", c.Delete)
}

type viewData struct {
	Title   string
	Tasks   []*Task
	Summary string
	Error   string
	Draft   string
}

type createInput struct {
	Title string `validate:"required,max=120"`
}

func (c *Controller) Index(w http.ResponseWriter, r *http.Request, _ router.Params) {
	list, err := c.repo.List(r.Context())
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	open := 0
	for _, t := range list {
		if !t.Done {
			open++
		}
	}
	c.Render(w, "tasks/index", viewData{
		Title:   "Tasks",
		Tasks:   list,
		Summary: strconv.Itoa(open) + " terbuka",
		Error:   r.URL.Query().Get("error"),
		Draft:   r.URL.Query().Get("title"),
	})
}

func (c *Controller) Create(w http.ResponseWriter, r *http.Request, _ router.Params) {
	in := createInput{Title: strings.TrimSpace(r.PostFormValue("title"))}
	if err := validation.Struct(&in); err != nil {
		msg := "Judul wajib diisi."
		if in.Title != "" {
			msg = "Judul maksimal 120 karakter."
		}
		q := url.Values{"error": {msg}, "title": {in.Title}}
		http.Redirect(w, r, "/tasks?"+q.Encode(), http.StatusSeeOther)
		return
	}
	t := &Task{Title: in.Title, CreatedAt: time.Now().UTC()}
	if err := c.repo.Create(r.Context(), t); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	http.Redirect(w, r, "/tasks", http.StatusSeeOther)
}

func (c *Controller) Toggle(w http.ResponseWriter, r *http.Request, p router.Params) {
	id, err := strconv.ParseInt(p["id"], 10, 64)
	if err != nil {
		http.Error(w, "id tugas tidak valid", http.StatusBadRequest)
		return
	}
	if err := c.repo.Toggle(r.Context(), id); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	http.Redirect(w, r, "/tasks", http.StatusSeeOther)
}

func (c *Controller) Delete(w http.ResponseWriter, r *http.Request, p router.Params) {
	id, err := strconv.ParseInt(p["id"], 10, 64)
	if err != nil {
		http.Error(w, "id tugas tidak valid", http.StatusBadRequest)
		return
	}
	if err := c.repo.Delete(r.Context(), id); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	http.Redirect(w, r, "/tasks", http.StatusSeeOther)
}
```

- **Validasi:** `validation.Struct` memeriksa aturan `required,max=120`. Input dipangkas dengan `strings.TrimSpace` agar input berisi spasi saja ditolak.
- **Post/Redirect/Get:** Setiap `POST` merespons dengan `303 See Other`, mengembalikan pesan error dan draf judul melalui parameter query.
- **CSRF:** Aktif otomatis pada `app.New(...)` — mengatur cookie `XSRF-TOKEN` pada request `GET`, menyuntikkan field tersembunyi `csrf_token` otomatis melalui `app.RenderView`, dan menolak `POST` tidak valid dengan `403 Forbidden`. Set `DisableCSRF: true` di `app.Config` untuk aplikasi khusus API.

### 5.2 Hubungkan aplikasi di `main.go`

Ganti isi `main.go`:

```go
package main

import (
	"context"
	"log"
	"net/http"

	_ "modernc.org/sqlite"
	app "pkg.krewire.com/go/app"
	"pkg.krewire.com/go/web/router"

	"todo-app/app/modules/tasks"
	"todo-app/migrations"
)

func buildApp(ctx context.Context) (*app.Application, error) {
	a := app.New(app.Config{Name: "todo-app"}).
		WithMigrations(migrations.Files)

	if err := a.Boot(ctx); err != nil {
		return nil, err
	}

	repo := tasks.NewRepository(a.DB())
	a.RegisterController("/tasks", tasks.NewController(repo))
	a.Route(func(r *router.Router) {
		r.Get("/", func(w http.ResponseWriter, req *http.Request, _ router.Params) {
			http.Redirect(w, req, "/tasks", http.StatusFound)
		})
	})
	return a, nil
}

func main() {
	ctx := context.Background()
	a, err := buildApp(ctx)
	if err != nil {
		log.Fatal(err)
	}
	if err := a.Run(ctx); err != nil {
		log.Fatal(err)
	}
}
```

---

## Langkah 6: Jalankan dan Uji

Jalankan aplikasi:

```bash
go mod tidy
krew dev
```

Buka <http://localhost:8080>, tambahkan tugas, kirim judul kosong untuk menguji validasi, ubah status tugas, lalu hapus tugas.

Uji proteksi CSRF dari terminal lain:

```bash
curl -i -d title=Hack http://localhost:8080/tasks
```

```text
HTTP/1.1 403 Forbidden
...
{"code":"forbidden","message":"csrf token mismatch"}
```

Tambahkan pengujian end-to-end pada `main_test.go`:

```go
package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

func TestTaskFlow(t *testing.T) {
	t.Setenv("DATABASE_URL", "sqlite://"+filepath.Join(t.TempDir(), "test.db"))

	a, err := buildApp(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	defer a.Shutdown(context.Background())

	get := httptest.NewRecorder()
	a.ServeHTTP(get, httptest.NewRequest(http.MethodGet, "/tasks", nil))
	if get.Code != http.StatusOK {
		t.Fatalf("GET /tasks = %d", get.Code)
	}

	cookie := get.Result().Cookies()[0]
	token := regexp.MustCompile(`name="csrf_token" value="([^"]+)"`).FindStringSubmatch(get.Body.String())[1]

	post := func(form url.Values) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPost, "/tasks", strings.NewReader(form.Encode()))
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
		req.AddCookie(cookie)
		rec := httptest.NewRecorder()
		a.ServeHTTP(rec, req)
		return rec
	}

	if rec := post(url.Values{"title": {"no token"}}); rec.Code != http.StatusForbidden {
		t.Fatalf("POST tanpa token CSRF = %d, harapannya 403", rec.Code)
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"   "}}); !strings.Contains(rec.Header().Get("Location"), "error=") {
		t.Fatalf("judul kosong seharusnya redirect dengan error, hasil %q", rec.Header().Get("Location"))
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"Tulis tutorial"}}); rec.Code != http.StatusSeeOther {
		t.Fatalf("POST valid = %d, harapannya 303", rec.Code)
	}

	list := httptest.NewRecorder()
	a.ServeHTTP(list, httptest.NewRequest(http.MethodGet, "/tasks", nil))
	if !strings.Contains(list.Body.String(), "Tulis tutorial") {
		t.Fatal("tugas baru tidak tampil di GET /tasks")
	}
}
```

Jalankan pengujian dan lihat coverage:

```bash
krew test
krew test coverage
```

Untuk penulisan suite BDD (`Describe`, `It`) dan assertion fluent (`Expect`), impor `pkg.krewire.com/go/testing` (`package test`).

---

## Langkah 7: Build dan Deploy

Kompilasi binary produksi:

```bash
krew build
```

Cross-compile untuk Linux:

```bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 krew build
```

Salin binary, `krewire.yaml`, dan `views/` ke server Anda lalu jalankan:

```bash
scp -r .krewire/build/bin/todo-app krewire.yaml views user@server:/opt/todo-app/
ssh user@server 'cd /opt/todo-app && PORT=8080 DATABASE_URL=sqlite:///opt/todo-app/data.db ./todo-app'
```

Untuk systemd unit, reverse proxy dengan TLS, dan image container, lanjutkan ke [Deployment & Operations](/id/guides/deployment-and-operations).

---

## Ringkasan

| Alat / Paket | Fungsi |
| :--- | :--- |
| `krew new --app`, `krew make resource` | Scaffold aplikasi, model, repository, dan migrasi SQL |
| `DATABASE_URL` + `krew migrate` | Koneksi database dan perubahan skema berversi |
| `orm/repository` | Query dan CRUD type-safe untuk model domain |
| `.kiw` + Krewire UI | View server-rendered dengan komponen siap pakai |
| `web.BaseController` + `RegisterController` | Pengelompokan route, middleware, dan `c.Render` |
| `validation` + CSRF otomatis | Validasi input dan proteksi CSRF berbasis token bawaan |
| `krew dev`, `krew test`, `krew build` | Pengembangan, pengujian, dan build produksi |

## Langkah Berikutnya

- Pahami alur rendering saat build dan per request: [Alur Data: SSG vs Runtime](/id/architecture/data-flow).
- Pelajari lebih dalam: [App workload](/id/workloads/app), [`web`](/id/web-ui/web), [Database & ORM](/id/data-services/database-and-orm), dan [Kontrol keamanan](/id/security-platforms/security).
- Lanjut ke [**2.7 DSL `.kiw` →**](/id/getting-started/dsl).
