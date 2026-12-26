---
title: "Build a Fullstack App in 15 Minutes"
description: "Build a task manager with krew new --app, SQLite via Krewire ORM and migrations, .kiw views with Krewire UI components, validated CSRF-protected forms, and a single production binary."
date: "2026-12-22"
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

You will build **todo-app**, a task manager backed by SQLite with server-side validation, CSRF protection on every form, `.kiw` views styled with Krewire UI components, and a single binary ready to deploy.

<div class="overview-grid">

  <div class="chapter-card">
    <p class="chapter-card-desc"><b>Time:</b> about 15 minutes.<br><b>You need:</b> Go 1.27.3+, <code>krew</code> (see the <a href="/getting-started/quickstart">Quickstart</a>), and network access for <code>go get</code>.<br><b>You learn:</b> <code>krew new --app</code>, <code>krew make</code>, <code>orm/repository</code>, migrations, <code>.kiw</code> views, controllers, <code>validation</code>, automatic CSRF protection, and <code>krew build</code>.</p>
  </div>

</div>

---

## Step 1: Scaffold the App

```bash
krew new todo-app --app
cd todo-app
```

Here is the final structure you will build across the next steps:

```text
todo-app/
├── main.go                           # app bootstrap, routes, and server startup
├── krewire.yaml                      # project configuration
├── .env                              # environment variables (DATABASE_URL, PORT)
├── migrations/                       # timestamped SQL migrations
│   └── embed.go
├── views/
│   └── tasks/
│       └── index.kiw                 # task board template
└── app/
    └── modules/
        └── tasks/
            ├── entity.go             # pure TaskEntity domain struct
            ├── model.go              # Task model struct & ToEntity()
            ├── dto.go                # TaskDTO, Create/Update requests & conversions
            ├── repository.go         # database queries via Krewire ORM
            └── controller.go         # HTTP handlers and view rendering
```

Run the scaffold once to confirm your environment:

```bash
krew dev
```

Open <http://localhost:8080>, then stop the server with `Ctrl+C`.

---

## Step 2: Model, Repository, and Migration

### 2.1 Add the SQLite driver

```bash
go get modernc.org/sqlite@latest
```

### 2.2 Scaffold the domain module

Generate the model, repository, and SQL migration in one command:

```bash
krew make resource Task
```

This generates `app/modules/tasks/entity.go`, `app/modules/tasks/model.go`, `app/modules/tasks/dto.go`, `app/modules/tasks/repository.go`, and a timestamped migration.

Update `app/modules/tasks/model.go`:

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

Update `app/modules/tasks/repository.go`:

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

### 2.3 Write the migration

Fill in the generated `migrations/<timestamp>_create_tasks.sql`:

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

Embed the migrations directory with `migrations/embed.go`:

```go
package migrations

import "embed"

//go:embed *.sql
var Files embed.FS
```

### 2.4 Configure `.env`

Set `DATABASE_URL` in `.env`:

```env
DATABASE_URL=sqlite://./todo.db
PORT=8080
```

Manage schema changes with `krew`:

```bash
krew make migration add_due_date   # create a new timestamped migration
krew migrate up                    # apply pending migrations
krew migrate status                # inspect applied and pending migrations
krew migrate down                  # roll back the last migration (alias: rollback)
krew migrate reset                 # roll back all applied migrations
krew migrate refresh               # roll back all and re-run migrations
krew migrate fresh                 # drop all migrations and re-run from scratch
krew migrate redo                  # roll back and re-apply the last migration
```

---

## Step 3: Add Domain Queries

Add task-specific queries to `app/modules/tasks/repository.go`:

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

## Step 4: Create the `.kiw` View

Create `views/tasks/index.kiw`:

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
    <Input name="title" id="title" label="New task" placeholder="Write the release notes" value={draft} />
    <Button type="submit" variant="primary" text="Add task" />
  </form>

  <ul class="task-list">
    <if={tasks}>
      <for task in={tasks}>
        <li class="task-row">
          <form method="post" action="/tasks/{task.ID}/toggle">
            <button type="submit" class="task-check" aria-label="Toggle task"><if={task.Done}>✓<else>○</if></button>
          </form>
          <span class="task-title">{task.Title}</span>
          <if={task.Done}><Badge variant="success" size="sm" text="done" /></if>
          <form method="post" action="/tasks/{task.ID}/delete">
            <Button type="submit" variant="ghost" size="sm" text="Delete" />
          </form>
        </li>
      </for>
    <else>
      <li class="task-empty">No tasks yet. Add your first one above.</li>
    </if>
  </ul>

  <Card title="How this page works" variant="default">
    <p>GET /tasks loads rows from SQLite and renders this view. Each form submits to a validated controller action.</p>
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

- `{title}`, `{summary}`, `{token}`, and `{draft}` map to exported fields on the view data (`Title`, `Summary`, `Token`, `Draft`).
- `<if={tasks}> … <for task in={tasks}> … </for> <else> … </if>` iterates over tasks and renders the empty state when the slice is empty.
- Pass request data to Krewire UI components as props (`text={summary}`, `value={draft}`, `message={error}`). Browse all available components in the [UI catalog](/ui/components).

---

## Step 5: Controller, Validation, CSRF, and App Wiring

### 5.1 Create the controller

Create `app/modules/tasks/controller.go`:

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
		Summary: strconv.Itoa(open) + " open",
		Error:   r.URL.Query().Get("error"),
		Draft:   r.URL.Query().Get("title"),
	})
}

func (c *Controller) Create(w http.ResponseWriter, r *http.Request, _ router.Params) {
	in := createInput{Title: strings.TrimSpace(r.PostFormValue("title"))}
	if err := validation.Struct(&in); err != nil {
		msg := "Title is required."
		if in.Title != "" {
			msg = "Title must be 120 characters or fewer."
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
		http.Error(w, "invalid task id", http.StatusBadRequest)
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
		http.Error(w, "invalid task id", http.StatusBadRequest)
		return
	}
	if err := c.repo.Delete(r.Context(), id); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	http.Redirect(w, r, "/tasks", http.StatusSeeOther)
}
```

- **Validation:** `validation.Struct` enforces `required,max=120`. Input is trimmed so whitespace-only submissions are rejected.
- **Post/Redirect/Get:** Every `POST` responds with `303 See Other`, returning validation messages and the draft title in query parameters.
- **CSRF:** Enabled by default on `app.New(...)` — sets an `XSRF-TOKEN` cookie on `GET` requests, injects the matching hidden `csrf_token` field automatically via `app.RenderView`, and rejects invalid `POST` requests with `403 Forbidden`. Set `DisableCSRF: true` in `app.Config` for API-only apps.

### 5.2 Wire the app in `main.go`

Replace `main.go`:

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

## Step 6: Run and Test

Start the app:

```bash
go mod tidy
krew dev
```

Open <http://localhost:8080>, add a task, submit an empty title to verify validation, toggle a task, and delete it.

Verify CSRF protection from a second terminal:

```bash
curl -i -d title=Hack http://localhost:8080/tasks
```

```text
HTTP/1.1 403 Forbidden
...
{"code":"forbidden","message":"csrf token mismatch"}
```

Add an end-to-end test in `main_test.go`:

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
		t.Fatalf("POST without CSRF token = %d, want 403", rec.Code)
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"   "}}); !strings.Contains(rec.Header().Get("Location"), "error=") {
		t.Fatalf("blank title should redirect with error, got %q", rec.Header().Get("Location"))
	}
	if rec := post(url.Values{"csrf_token": {token}, "title": {"Write the tutorial"}}); rec.Code != http.StatusSeeOther {
		t.Fatalf("valid POST = %d, want 303", rec.Code)
	}

	list := httptest.NewRecorder()
	a.ServeHTTP(list, httptest.NewRequest(http.MethodGet, "/tasks", nil))
	if !strings.Contains(list.Body.String(), "Write the tutorial") {
		t.Fatal("new task not listed on GET /tasks")
	}
}
```

Run the test suite and inspect coverage:

```bash
krew test
krew test coverage
```

For BDD suites (`Describe`, `It`) and fluent assertions (`Expect`), import `pkg.krewire.com/go/testing` (`package test`).

---

## Step 7: Build and Deploy

Compile a production binary:

```bash
krew build
```

Cross-compile for Linux:

```bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 krew build
```

Copy the binary, `krewire.yaml`, and `views/` to your server and start it:

```bash
scp -r .krewire/build/bin/todo-app krewire.yaml views user@server:/opt/todo-app/
ssh user@server 'cd /opt/todo-app && PORT=8080 DATABASE_URL=sqlite:///opt/todo-app/data.db ./todo-app'
```

For systemd units, TLS reverse proxies, and container images, see [Deployment & Operations](/guides/deployment-and-operations).

---

## Recap

| Tool / Package | Purpose |
| :--- | :--- |
| `krew new --app`, `krew make resource` | Scaffold app, model, repository, and SQL migration |
| `DATABASE_URL` + `krew migrate` | Database connection and versioned schema changes |
| `orm/repository` | Type-safe queries and CRUD bound to a domain model |
| `.kiw` + Krewire UI | Server-rendered views with ready-made components |
| `web.BaseController` + `RegisterController` | Route grouping, middleware, and `c.Render` |
| `validation` + automatic CSRF | Input validation and built-in token-based CSRF protection |
| `krew dev`, `krew test`, `krew build` | Develop, test, and build for deployment |

## Next Steps

- Learn how build-time and per-request rendering fit together: [Data Flow: SSG vs Runtime](/architecture/data-flow).
- Explore [App workload](/workloads/app), [`web`](/web-ui/web), [Database & ORM](/data-services/database-and-orm), and [Security controls](/security-platforms/security).
- Continue to [**2.7 The `.kiw` DSL →**](/getting-started/dsl).
