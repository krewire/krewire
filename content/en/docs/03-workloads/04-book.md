---
title: "Documentation Book (book)"
description: "Compile Markdown manuscripts into responsive, book-shaped documentation portals with Krewire native book engine, automated chapter ordering, search, and themes."
date: "2026-12-22"
---

# Documentation Book (`book`)

The **`book`** workload compiles folders of Markdown manuscripts into structured, responsive, book-shaped documentation portals.

Powered by Krewire's built-in **`book`** engine, it operates with zero external dependencies and compiles hundreds of documentation pages into static HTML in less than **15 milliseconds**.

---

## Architectural Characteristics

1. **Pure Go Standard Library:** pure Go standard library without external runtime dependencies.
2. **Automated Chapter Ordering:** Files and directories with numeric prefixes (`01-overview`, `02-guide`) are automatically converted into numbered chapters and subchapters with clean URL slugs.
3. **Responsive Navigation & Search:** Built-in collapsible sidebar, quick chapter search filter, keyboard shortcut navigation (`/` to search), and breadcrumbs.
4. **Instant Live Authoring:** `krew dev` or `krew serve` provides a local HTTP server that re-renders Markdown files dynamically on browser refresh.
5. **Dark & Light Theming:** Built-in theme switcher with automatic OS preference detection and `localStorage` persistence.

---

## Scaffolding a `book` Project

```bash
krew new my-book --book
cd my-book
```

Directory layout:

```text
my-book/
└── content/              # Documentation manuscript files
    ├── 01-introduction/
    │   ├── index.md      # Chapter 1 overview
    │   ├── 01-welcome.md # Subchapter 1.1
    │   └── 02-setup.md   # Subchapter 1.2
    ├── 02-architecture/
    │   ├── index.md      # Chapter 2 overview
    │   └── 01-layers.md  # Subchapter 2.1
    └── 03-api/
        └── index.md      # Chapter 3 overview
```

---

## Chapter Ordering Rules

The book engine uses deterministic naming rules to generate human-friendly navigation:

| Directory or File Name | Number | Slug | Display Title |
| :--- | :--- | :--- | :--- |
| `01-introduction` | 1 | `introduction` | `1. Introduction` |
| `01-welcome.md` | 1.1 | `welcome` | `1.1 Welcome to the Guide` |
| `02-getting-started` | 2 | `getting-started` | `2. Getting Started` |
| `01-installation.md` | 2.1 | `installation` | `2.1 Installation` |

> [!NOTE]
> Titles are extracted automatically from the first `# Heading` in each Markdown file. If no heading is present, the slug is formatted as the title.

---

## Frontmatter Support

The book compiler tolerates YAML frontmatter blocks, allowing manuscript files to be shared seamlessly with SSG collections:

```markdown
---
title: "Installation Guide"
description: "How to set up the toolchain on Linux and macOS"
date: "2026-12-22"
---

# Installation Guide

Follow the instructions below to install the binaries...
```

The frontmatter is automatically stripped before Markdown rendering, ensuring clean HTML output.

---

## Configuration (`krewire.yaml`)

```yaml
project:
  name: "ecosystem-docs"
  version: "v0.4.3"

# Source directory containing markdown manuscripts
input: "content"

build:
  output: ".krewire/build"
  base: "/"
```

---

## Customizing Layout

By default, every book ships with a complete responsive navbar, collapsible sidebar, search filter, and dark/light theme switcher — no extra template files are needed.

If you want to customize the top navigation bar or sidebar structure, place Go `html/template` partial overrides inside `views/layouts/` (or `layouts/`):

- `views/layouts/navbar.tmpl` — Must define `{{define "navbar"}}...{{end}}`.
- `views/layouts/sidebar.tmpl` — Must define `{{define "sidebar"}}...{{end}}`.

`krew build --target book` discovers these files automatically.

### Minimal `navbar.tmpl` Example

```html
{{define "navbar"}}
<header class="topbar">
  <nav class="container">
    <a class="brand" href="{{if .HomeURL}}{{.HomeURL}}{{else}}{{.BasePath}}{{end}}">
      <span class="brand-text">{{.Book.Title}}</span>
    </a>
    <div class="nav-links">
      <a class="nav-link" href="{{.BasePath}}">Docs</a>
      <a class="nav-link" href="https://github.com/your-org/your-repo" target="_blank" rel="noopener">GitHub</a>
    </div>
    <div class="topbar-actions">
      {{if .Theme}}{{.Theme.Button}}{{end}}
    </div>
  </nav>
</header>
{{end}}
```

### Available Template Variables

| Variable | Type | Description |
| :--- | :--- | :--- |
| `.BasePath` | `string` | Base URL path for the book (e.g., `/` or `/id/`). |
| `.HomeURL` | `string` | Optional home link URL for the brand logo. |
| `.Locale` | `string` | Active locale code (e.g., `en`, `id`). |
| `.Book` | `*Book` | Book metadata (`Title`, `Description`, etc.). |
| `.Chapter` | `*Chapter` | Active chapter data on chapter pages. |
| `.Toc` | `[]tocEntry` | Nested table-of-contents tree for the sidebar. |
| `.Crumbs` | `[]crumb` | Breadcrumb items for the current page. |
| `.NavLinks` | `[]Link` | Optional configured navigation links. |
| `.FooterText` | `string` | Optional footer text. |
| `.Version` | `string` | Project version string. |
| `.Theme` | `*Theme` | Theme helper providing `{{.Theme.Button}}`. |
| `.StepIndex` / `.TotalSteps` | `int` | Current step index and total steps for progress tracking. |
| `.ProgressKey` | `string` | `localStorage` key used for learning progress. |
| `.CurrentLink` | `string` | Canonical URL path of the active page. |
| `.Stylesheet` / `.Script` | `string` | Resolved URLs for the unified Krewire UI CSS and JS bundle. |

---

## Native CLI Usage (`krew`)

Build and serve your book directly with `krew`:

```bash
# Build book to output directory
krew build

# Serve book locally with live re-rendering
krew serve
```
