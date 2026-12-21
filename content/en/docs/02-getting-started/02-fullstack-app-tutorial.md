---
title: "Build a Fullstack App in 15 Minutes"
description: "Zero-to-hero tutorial: scaffold an app with krew new --app, store data in SQLite through orm with migrations, render .kiw pages with Krewire UI components, handle validated CSRF-protected forms, and ship a single binary."
date: "2026-11-09"
---

# Build a Fullstack App in 15 Minutes

<nav class="track-crumbs" aria-label="Beginner track">
<span class="track-crumbs-label">Beginner track</span>
<ol>
<li><a href="/">Choose a path</a></li>
<li><a href="/getting-started">Getting Started</a></li>
<li><a href="/getting-started/quickstart">1 · Quickstart</a></li>
<li aria-current="step"><span>2 · Fullstack app</span></li>
<li><a href="/getting-started/dsl">3 · The .kiw DSL</a></li>
</ol>
</nav>

You will build **todo-app**, a small task manager: a page that lists tasks stored in SQLite, a form to add a task with server-side validation, buttons to complete and delete tasks, CSRF protection on every form, and a single binary you can copy to a server.

<div class="overview-grid">

  <div class="chapter-card">
    <p class="chapter-card-desc"><b>Time:</b> about 15 minutes.<br><b>You need:</b> Go 1.27.3+, <code>krew</code> (see the <a href="/getting-started/quickstart">Quickstart</a>), and network access for <code>go get</code>.<br><b>You learn:</b> <code>krew new --app</code>, <code>krew make</code>, <code>orm</code>, migrations, <code>.kiw</code> views, <code>validation</code>, <code>web.CSRF</code>, <code>krew build</code>.</p>
  </div>

</div>

Krewire provides the fullstack battery: HTTP router, dependency injection, multi-driver database ORM, schema migrations, validation, CSRF middleware, and `.kiw` component views.

---

## Step 1: Scaffold the App

```bash
krew new todo-app --app
cd todo-app
```

```text
INFO scaffolded Krewire project name=todo-app variant=app files=17
created todo-app/go.mod
created todo-app/krewire.yaml
created todo-app/main.go
created todo-app/internal/app/app.go
created todo-app/internal/config/config.go
created todo-app/internal/http/http.go
created todo-app/web/layouts/shell.go
created todo-app/web/pages/pages.go
created todo-app/web/components/components.go
created todo-app/web/theme/theme.go
created todo-app/assets/embed.go
created todo-app/assets/public/app.css
created todo-app/assets/public/app.js
...
```

The parts you will touch:

```text
todo-app/
├── main.go                 # loads `krewire.yaml`, builds the app, runs it — unchanged
├── internal/app/app.go     # wiring: providers registered in the app container
├── internal/http/http.go   # a sample JSON API (/api/status) — unchanged
├── web/layouts/shell.go    # the HTML shell around every page — unchanged
└── web/pages/pages.go      # the pages and their data
```

Run it once to see the scaffold:

```bash
krew dev
```

Open <http://localhost:8080>, then stop the server with `Ctrl+C`.

---

## Step 2: Define the Data Model and Migration

### 2.1 Add the SQLite driver

```bash
go get modernc.org/sqlite@latest
```

### 2.2 Generate the model

```bash
krew make model Task
```

This creates `internal/models/task.go`. Replace its contents with:

```go
package models

import (
	"time"
)

// Task is one row of the tasks table.
type Task struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Done      bool      `json:"done"`
	CreatedAt time.Time `json:"created_at"`
}
```

Keep the domain model free of database table names or `db:` tags. In a **domain-first** layout, each domain lives in its own folder (`app/modules/tasks/`, `app/modules/orders/`, `app/modules/customers/`), with its own `model.go` and `repository.go`:

```go
// app/modules/tasks/repository.go
package tasks

import (
	"pkg.krewire.com/go/data/orm"
	"pkg.krewire.com/go/data/orm/repository"
)

const tasksTable = "tasks"

// Repository provides type-safe persistence for Task using Krewire ORM.
type Repository struct {
	*repository.BaseRepository[Task]
}

// NewRepository binds Task to the "tasks" database table.
func NewRepository(db *orm.DB) *Repository {
	return &Repository{
		BaseRepository: repository.New[Task](db, tasksTable),
	}
}
```

You can scaffold the model, repository, and migration in one command using either **`krew make model -m Task`** or **`krew make resource Task`** — no duplicate record struct or manual `toDomain()` needed. `repository.New[Task](db, tasksTable)` maps exported fields to snake_case columns (`CreatedAt` → `created_at`), gives you `FindByID`, `FindAll`, `FindWhere`, `Paginate`, `Create`, `Update`, `Save`, `Delete`, and `Transaction`, and keeps `model.go` completely free of database tags or `TableName()`.

### 2.3 Write the migration

```bash
krew make migration create_tasks
```

`krew` creates `migrations/<timestamp>_create_tasks.sql` with empty `-- +up` and `-- +down` sections. Fill them in:

```sql
-- Migration: create_tasks
-- Created at: 2026-11-09T12:38:54Z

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

Embed the migrations folder into the binary with `migrations/embed.go`:

```go
// Package migrations embeds the SQL files created by `krew make migration`.
package migrations

import "embed"

//go:embed *.sql
var Files embed.FS
```

### 2.4 Open the database and apply migrations

Create `internal/db/db.go`:

```go
// Package db opens the SQLite database and applies the embedded migrations.
package db

import (
	"context"
	"fmt"
	"io/fs"
	"sort"
	"strings"
	"time"

	"pkg.krewire.com/go/data/orm"
	_ "modernc.org/sqlite" // pure-Go SQLite driver, registers "sqlite"

	"todo-app/migrations"
)

// Open opens (or creates) the SQLite file at path and migrates it.
func Open(ctx context.Context, path string) (*orm.DB, error) {
	db, err := orm.NewSQLite(orm.SQLiteConfig{
		Path:       path,
		DriverName: "sqlite",
		// One writer keeps SQLite simple and avoids "database is locked".
		MaxOpenConns: 1,
	})
	if err != nil {
		return nil, err
	}
	if err := db.Ping(ctx); err != nil {
		return nil, fmt.Errorf("db: ping: %w", err)
	}
	if err := migrate(ctx, db); err != nil {
		return nil, err
	}
	return db, nil
}

// migrate runs the "-- +up" section of every migration that is not yet
// recorded in schema_migrations, in file-name (timestamp) order.
func migrate(ctx context.Context, db *orm.DB) error {
	if _, err := db.Exec(ctx, `CREATE TABLE IF NOT EXISTS schema_migrations (
  version    TEXT PRIMARY KEY,
  applied_at DATETIME NOT NULL
)`); err != nil {
		return fmt.Errorf("db: schema_migrations: %w", err)
	}
	names, err := fs.Glob(migrations.Files, "*.sql")
	if err != nil {
		return err
	}
	sort.Strings(names)
	for _, name := range names {
		var n int
		if err := db.QueryRow(ctx, `SELECT COUNT(*) FROM schema_migrations WHERE version = ?`, name).Scan(&n); err != nil {
			return err
		}
		if n > 0 {
			continue
		}
		src, err := migrations.Files.ReadFile(name)
		if err != nil {
			return err
		}
		// orm.Tx exposes only Commit/Rollback, so the migration transaction
		// uses the underlying *sql.DB.
		tx, err := db.SQLDB().BeginTx(ctx, nil)
		if err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, upSection(string(src))); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("db: migrate %s: %w", name, err)
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)`, name, time.Now().UTC()); err != nil {
			_ = tx.Rollback()
			return err
		}
		if err := tx.Commit(); err != nil {
			return err
		}
	}
	return nil
}

// upSection returns the SQL between "-- +up" and "-- +down".
func upSection(src string) string {
	_, after, found := strings.Cut(src, "-- +up")
	if !found {
		return src
	}
	up, _, _ := strings.Cut(after, "-- +down")
	return up
}
```

**The migration workflow from now on:**

1. `krew make migration add_due_date` — a new timestamped file sorts after the previous ones.
2. Write the change in `-- +up` (for example `ALTER TABLE tasks ADD COLUMN due_date DATETIME;`) and its reversal in `-- +down`.
3. Restart the app. `migrate` applies only files not yet recorded in `schema_migrations`.
4. To roll back by hand, run the `-- +down` SQL and delete the row from `schema_migrations`.

> **Prototyping shortcut:** `db.AutoMigrate(ctx, &models.Task{})` creates a table straight from the struct (`CREATE TABLE IF NOT EXISTS`). It never alters existing tables, so switch to migration files once you have data to keep.

---

## Step 3: Write the CRUD Queries

Create `internal/tasks/tasks.go` with the store. The imports already include what Step 5 adds to this same file, so the project compiles again at the end of Step 5:

```go
// Package tasks holds the task store and the HTML form handlers.
package tasks

import (
	"context"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"pkg.krewire.com/go/data/orm"
	"pkg.krewire.com/go/core/validation"
	"pkg.krewire.com/go/web"

	"todo-app/internal/models"
)

// Store wraps the database with the queries the app needs.
type Store struct{ DB *orm.DB }

// List returns open tasks first, newest first.
func (s *Store) List(ctx context.Context) ([]models.Task, error) {
	var out []models.Task
	err := s.DB.Model(&models.Task{}).WithContext(ctx).
		OrderBy("done", "ASC").OrderBy("id", "DESC").
		FindAll(&out)
	return out, err
}

// Create inserts a task and fills in its ID.
func (s *Store) Create(ctx context.Context, t *models.Task) error {
	_, err := s.DB.Model(t).WithContext(ctx).Insert(t)
	return err
}

// Toggle flips the done flag of one task.
func (s *Store) Toggle(ctx context.Context, id int64) error {
	var t models.Task
	if err := s.DB.Model(&t).WithContext(ctx).Find(&t, id); err != nil {
		return err
	}
	t.Done = !t.Done
	_, err := s.DB.Model(&t).WithContext(ctx).Update(&t)
	return err
}

// Delete removes one task.
func (s *Store) Delete(ctx context.Context, id int64) error {
	_, err := s.DB.Model(&models.Task{}).WithContext(ctx).Delete(&models.Task{}, id)
	return err
}

```

The query API reads like SQL: `Model(&T{})` picks the table, `Where`, `OrderBy`, `Limit`, and `Offset` narrow it, and `FindAll`, `Find`, `Insert`, `Update`, `Delete`, or `Count` run it. Values always travel as bound parameters, never as concatenated SQL.

---

## Step 4: Build the Page in `.kiw` with Krewire UI

### 4.1 The view

Create `web/views/TaskBoard.kiw`:

```html
<main class="board">
  <header class="board-head">
    <h1>{title}</h1>
    <Badge variant="primary" text={summary} />
  </header>

  {#if error}
  <Alert variant="error" title="Task not saved" message={error} />
  {/if}

  <form method="post" action="/tasks" class="task-form">
    <input type="hidden" name="csrf_token" value="{token}">
    <Input name="title" id="title" label="New task" placeholder="Write the release notes" value={draft} />
    <Button type="submit" variant="primary" text="Add task" />
  </form>

  <ul class="task-list">
    {#each tasks as task}
    <li class="task-row">
      <form method="post" action="/tasks/{task.ID}/toggle">
        <input type="hidden" name="csrf_token" value="{token}">
        <button type="submit" class="task-check" aria-label="Toggle task">{#if task.Done}✓{:else}○{/if}</button>
      </form>
      <span class="task-title">{task.Title}</span>
      {#if task.Done}<Badge variant="success" size="sm" text="done" />{/if}
      <form method="post" action="/tasks/{task.ID}/delete">
        <input type="hidden" name="csrf_token" value="{token}">
        <Button type="submit" variant="ghost" size="sm" text="Delete" />
      </form>
    </li>
    {:else}
    <li class="task-empty">No tasks yet. Add your first one above.</li>
    {/each}
  </ul>

  <Card title="How this page works" variant="default">
    <p>GET / runs a Go function that queries SQLite and passes the rows to this .kiw view.
    Every form posts back to a Go handler that validates the input and redirects.</p>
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

- `{title}`, `{token}`, `{draft}` read fields of the page data (`Title`, `Token`, `Draft`) — the first letter is capitalized for you.
- `{#each tasks as task} … {:else} … {/each}` loops over the rows and shows the `{:else}` part when there are none; `{task.ID}` and `{task.Title}` read the current row.
- `<Badge>`, `<Alert>`, `<Input>`, `<Button>`, and `<Card>` are Krewire UI components. Browse their props in the [UI catalog](/ui/components).

> **Rule of thumb for dynamic data:** pass request data to components **as props** (`text={summary}`, `value={draft}`, `message={error}`). The content *between* a component's tags (its body, like the paragraph inside `<Card>`) is rendered on its own, without access to the page data — keep it static. That is why the form and the list are plain HTML around self-closing components. The [data-flow guide](/architecture/data-flow) explains the mechanics.

### 4.2 Load `.kiw` views into the app

Create `web/views/views.go`. It registers the whole Krewire UI catalog plus every `.kiw` file in the folder as components of the `web.App`:

```go
// Package views turns the .kiw files in this directory into components the
// web app can render, the same way `krew build` loads components/ for a site.
package views

import (
	"embed"
	"io/fs"
	"strings"

	"github.com/krewire/ui/kiw"
	"github.com/krewire/ui"
	"pkg.krewire.com/go/web"
	"pkg.krewire.com/go/web"
)

//go:embed *.kiw
var files embed.FS

// Register parses the Krewire UI catalog (Card, Input, Button, Badge, Alert,
// ...) and this package's own .kiw views, and registers them as components
// on the app. A view with the same name as a UI component wins.
func Register(a *web.App) error {
	var css strings.Builder
	if err := register(a, ui.ComponentsFS, &css); err != nil {
		return err
	}
	if err := register(a, files, &css); err != nil {
		return err
	}
	// Pages link /assets/style.css automatically, but a live web.App does not
	// serve the component <style> blocks yet, so serve them ourselves.
	a.Asset("assets/style.css", css.String())
	return nil
}

func register(a *web.App, fsys fs.FS, css *strings.Builder) error {
	names, err := fs.Glob(fsys, "*.kiw")
	if err != nil {
		return err
	}
	for _, name := range names {
		src, err := fs.ReadFile(fsys, name)
		if err != nil {
			return err
		}
		mod, err := kiw.ParseKiw(string(src))
		if err != nil {
			return err
		}
		style := strings.Join(mod.Styles, "\n")
		css.WriteString(style + "\n")
		a.Component(ssg.Component{
			Name:  strings.TrimSuffix(name, ".kiw"),
			Body:  mod.Body,
			Style: style,
		})
	}
	return nil
}
```

### 4.3 Mount the page

Replace `web/pages/pages.go`:

```go
// Package pages defines the application's SSR page definitions
// (FRK-STR-006): data + mounts registered at assembly time.
package pages

import (
	"net/http"

	"pkg.krewire.com/go/web"
)

// Register wires all application pages into the web app. board computes the
// TaskBoard data per request, so "/" is a dynamic (server-rendered) page.
func Register(a *web.App, board func(*http.Request) (any, error)) {
	a.Page(web.PageSpec{
		Path:     "/",
		Title:    "Tasks",
		Layout:   "Shell",
		Root:     "TaskBoard",
		DataFunc: board,
	})
}
```

A page with `DataFunc` is **dynamic**: the function runs on every request, and its result is what `TaskBoard.kiw` sees. (A page with fixed `Data` instead is static and can be exported to HTML at build time.)

---

## Step 5: Handle Forms with Validation and CSRF Protection

### 5.1 Page data and form handlers

Append the rest of `internal/tasks/tasks.go`:

```go
// BoardData is the data the TaskBoard.kiw view renders.
type BoardData struct {
	Title   string
	Tasks   []models.Task
	Summary string // e.g. "2 open"
	Token   string // CSRF token for the hidden form fields
	Error   string
	Draft   string
}

// Board loads the data for GET /. Validation errors come back from the POST
// handler as query parameters (post/redirect/get).
func (s *Store) Board(r *http.Request) (any, error) {
	list, err := s.List(r.Context())
	if err != nil {
		return nil, err
	}
	remaining := 0
	for _, t := range list {
		if !t.Done {
			remaining++
		}
	}
	return BoardData{
		Title:   "Tasks",
		Tasks:   list,
		Summary: strconv.Itoa(remaining) + " open",
		Token:   web.CSRFFrom(r.Context()),
		Error:   r.URL.Query().Get("error"),
		Draft:   r.URL.Query().Get("title"),
	}, nil
}

// newTask is the form input, validated with validation struct tags.
type newTask struct {
	Title string `validate:"required,max=120"`
}

// CreateHandler handles POST /tasks.
func (s *Store) CreateHandler(w http.ResponseWriter, r *http.Request, _ web.Params) {
	in := newTask{Title: strings.TrimSpace(r.PostFormValue("title"))}
	if err := validation.Struct(&in); err != nil {
		msg := "Title is required."
		if in.Title != "" {
			msg = "Title must be 120 characters or fewer."
		}
		q := url.Values{"error": {msg}, "title": {in.Title}}
		web.Redirect(w, r, "/?"+q.Encode(), http.StatusSeeOther)
		return
	}
	t := &models.Task{Title: in.Title, CreatedAt: time.Now().UTC()}
	if err := s.Create(r.Context(), t); err != nil {
		web.Error(w, err)
		return
	}
	web.Redirect(w, r, "/", http.StatusSeeOther)
}

// ToggleHandler handles POST /tasks/{id}/toggle.
func (s *Store) ToggleHandler(w http.ResponseWriter, r *http.Request, p web.Params) {
	id, err := strconv.ParseInt(p["id"], 10, 64)
	if err != nil {
		web.Error(w, web.BadRequest("invalid task id"))
		return
	}
	if err := s.Toggle(r.Context(), id); err != nil {
		web.Error(w, err)
		return
	}
	web.Redirect(w, r, "/", http.StatusSeeOther)
}

// DeleteHandler handles POST /tasks/{id}/delete.
func (s *Store) DeleteHandler(w http.ResponseWriter, r *http.Request, p web.Params) {
	id, err := strconv.ParseInt(p["id"], 10, 64)
	if err != nil {
		web.Error(w, web.BadRequest("invalid task id"))
		return
	}
	if err := s.Delete(r.Context(), id); err != nil {
		web.Error(w, err)
		return
	}
	web.Redirect(w, r, "/", http.StatusSeeOther)
}
```

- **Validation:** `validation.Struct` checks the `validate:"required,max=120"` tags. Trim input first — `required` alone accepts a string of spaces.
- **Post/Redirect/Get:** every `POST` answers `303 See Other`. On a validation error the message and the typed title travel back as query parameters, and `Board` shows them in the `<Alert>` and the `<Input>`.
- **IDs from the URL:** routes use `{id}` placeholders; the value arrives in `p["id"]`.

### 5.2 Wire everything together

Update `internal/app/app.go`. Compared with the scaffold, it adds a `dbProvider`, registers the views, installs `rvweb.CSRF()`, and mounts the three `POST` routes:

```go
// Package app composes the application: it wires every
// dependency through the app container and returns the ready
// *web.App. cmd only calls this and runs.
package app

import (
	"context"
	"io/fs"

	rvapp "pkg.krewire.com/go/app"
	rvweb "pkg.krewire.com/go/web"
	"todo-app/assets"
	"todo-app/internal/config"
	"todo-app/internal/db"
	"todo-app/internal/http"
	"todo-app/internal/tasks"
	"todo-app/web/components"
	"todo-app/web/layouts"
	"todo-app/web/pages"
	"todo-app/web/theme"
	"todo-app/web/views"
)

type Config struct {
	Meta *config.Metadata
}

// webProvider assembles the SSR side of the app: theme, layout, pages, and
// embedded static assets.
type webProvider struct{}

// Register binds the web app singleton.
func (p *webProvider) Register(c *rvapp.Container) error {
	return rvapp.Singleton[*rvweb.App](c, func() *rvweb.App { return rvweb.NewApp() })
}

// Boot configures the app once the container can resolve it.
func (p *webProvider) Boot(c *rvapp.Container) error {
	a, err := rvapp.Resolve[*rvweb.App](c)
	if err != nil {
		return err
	}
	store, err := rvapp.Resolve[*tasks.Store](c)
	if err != nil {
		return err
	}
	a.Theme(theme.New())
	a.Layout(layouts.Shell())
	a.Component(components.Hero())
	if err := views.Register(a); err != nil {
		return err
	}

	// CSRF: GET requests receive an XSRF-TOKEN cookie, every POST must echo
	// it back in the csrf_token form field (or X-CSRF-Token header).
	a.Use(rvweb.CSRF())

	sub, err := fs.Sub(assets.Files, "public")
	if err != nil {
		return err
	}
	a.Static("/static", sub)
	pages.Register(a, store.Board)
	a.Router().Post("/tasks", store.CreateHandler)
	a.Router().Post("/tasks/{id}/toggle", store.ToggleHandler)
	a.Router().Post("/tasks/{id}/delete", store.DeleteHandler)
	return nil
}

// dbProvider opens the SQLite database, applies migrations, and binds the
// task store into the container.
type dbProvider struct{ path string }

// Register opens the database and binds the store.
func (p *dbProvider) Register(c *rvapp.Container) error {
	conn, err := db.Open(context.Background(), p.path)
	if err != nil {
		return err
	}
	return rvapp.Singleton[*tasks.Store](c, func() *tasks.Store {
		return &tasks.Store{DB: conn}
	})
}

// Boot does nothing for the database.
func (p *dbProvider) Boot(c *rvapp.Container) error { return nil }

// New assembles the full application and returns the ready *web.App
func New(meta *config.Metadata) (*rvweb.App, error) {
	container, err := rvapp.NewApp(
		&configProvider{meta: meta},
		&dbProvider{path: config.Env("TODO_DB", "todo.db")},
		&webProvider{},
		&http.Provider{},
	).Build()
	if err != nil {
		return nil, err
	}
	return rvapp.Resolve[*rvweb.App](container)
}

type configProvider struct {
	meta *config.Metadata
}

// Register binds the loaded config into the container.
func (p *configProvider) Register(c *rvapp.Container) error {
	return rvapp.Singleton[*Config](c, func() *Config {
		return &Config{Meta: p.meta}
	})
}

// Boot does nothing for config.
func (p *configProvider) Boot(c *rvapp.Container) error { return nil }
```

How CSRF protection works here: on a `GET`, `web.CSRF()` sets an `XSRF-TOKEN` cookie and exposes the same token through `web.CSRFFrom(r.Context())`, which `Board` puts in every form's hidden `csrf_token` field. On a `POST`, the middleware compares the field (or an `X-CSRF-Token` header) with the cookie and answers `403` when they differ — before your handler runs.

---

## Step 6: Run and Test It

```bash
go mod tidy
krew dev
```

Open <http://localhost:8080>: add a task, submit an empty title to see the validation error, toggle a task, delete one. The data lands in `todo.db` (set `TODO_DB` to use another file).

Check the CSRF guard from a second terminal — a `POST` without the token is rejected:

```bash
curl -i -d title=Hack http://localhost:8080/tasks
```

```text
HTTP/1.1 403 Forbidden
...
{"code":"forbidden","message":"csrf token mismatch"}
```

Lock the behaviour in with a test, `internal/app/app_test.go`:

```go
package app

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"regexp"
	"strings"
	"testing"

	"todo-app/internal/config"
)

// TestTaskFlow drives the real handler: GET issues a CSRF token, a POST
// without it is rejected, a valid POST stores a task that GET then lists.
func TestTaskFlow(t *testing.T) {
	t.Setenv("TODO_DB", filepath.Join(t.TempDir(), "test.db"))
	a, err := New(&config.Metadata{Project: config.Project{Name: "todo-app", Kind: "app"}})
	if err != nil {
		t.Fatal(err)
	}
	h := a.Handler()

	get := httptest.NewRecorder()
	h.ServeHTTP(get, httptest.NewRequest(http.MethodGet, "/", nil))
	if get.Code != http.StatusOK {
		t.Fatalf("GET / = %d", get.Code)
	}
	cookie := get.Result().Cookies()[0]
	token := regexp.MustCompile(`name="csrf_token" value="([^"]+)"`).FindStringSubmatch(get.Body.String())[1]

	post := func(form url.Values) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPost, "/tasks", strings.NewReader(form.Encode()))
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
		req.AddCookie(cookie)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec
	}

	if rec := post(url.Values{"title": {"no token"}}); rec.Code != http.StatusForbidden {
		t.Fatalf("POST without CSRF token = %d, want 403", rec.Code)
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"  "}}); !strings.Contains(rec.Header().Get("Location"), "error=") {
		t.Fatalf("blank title should redirect with an error, got %q", rec.Header().Get("Location"))
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"Write the tutorial"}}); rec.Code != http.StatusSeeOther {
		t.Fatalf("valid POST = %d, want 303", rec.Code)
	}

	list := httptest.NewRecorder()
	h.ServeHTTP(list, httptest.NewRequest(http.MethodGet, "/", nil))
	if !strings.Contains(list.Body.String(), "Write the tutorial") {
		t.Fatal("new task not listed on GET /")
	}
}
```

```bash
krew test
```

```text
INFO running tests module=todo-app
INFO go test args="test ./..."
ok  	todo-app/internal/app	0.552s
```

---

## Step 7: Build a Single Binary and Deploy

```bash
krew build
```

```text
INFO building binary kind=app entry=. output=.../todo-app/.krewire/build/bin/todo-app
created .../todo-app/.krewire/build/bin/todo-app
```

The binary embeds the views, the Krewire UI components, the migrations, and the static assets. The SQLite driver is pure Go, so you can cross-compile for a Linux server from any machine:

```bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 krew build
file .krewire/build/bin/todo-app
```

```text
.krewire/build/bin/todo-app: ELF 64-bit LSB executable, x86-64, version 1 (SYSV), statically linked, ...
```

Deploy by copying **two files** — the scaffolded `main.go` reads `krewire.yaml` from the working directory at start-up:

```bash
scp .krewire/build/bin/todo-app user@server:/opt/todo-app/
ssh user@server 'cd /opt/todo-app && APP_ADDR=:8080 TODO_DB=/opt/todo-app/data.db ./todo-app'
```

On first start the binary creates the database file and applies the migrations. For a systemd unit, a reverse proxy with TLS, or a container image, continue with [Deployment & Operations](/guides/deployment-and-operations).

---

## The Companion Project

The complete, tested code of this tutorial lives in the krewire.com repository:

```bash
git clone --depth 1 https://github.com/krewire/krewire.com
cd krewire/examples/todo-app
go test ./...
go run .
```

Its `go.mod` pins the exact core version this tutorial was verified with.

## Recap

| You used | For |
| :--- | :--- |
| `krew new --app`, `krew make model`, `krew make migration` | Scaffolding the app, the model, and the SQL migration |
| `orm` + `modernc.org/sqlite` | SQLite access with a fluent, parameterized query API |
| `.kiw` + Krewire UI | The page, with `Badge`, `Alert`, `Input`, `Button`, and `Card` |
| `web.PageSpec{DataFunc}` | Per-request data for the page |
| `validation` + post/redirect/get | Server-side validation with friendly errors |
| `web.CSRF()` | Token-based CSRF protection on every form |
| `krew dev`, `krew test`, `krew build` | Develop, verify, and ship one binary |

## Next Steps

- Understand when data is resolved at build time and when per request: [Data Flow: SSG vs Runtime](/architecture/data-flow).
- Go deeper into the pieces: [App workload](/workloads/app), [`web`](/web-ui/web), [Database & ORM](/data-services/database-and-orm), [Security controls](/security-platforms/security).
- Learn every `.kiw` feature: [**2.7 The `.kiw` DSL →**](/getting-started/dsl)
