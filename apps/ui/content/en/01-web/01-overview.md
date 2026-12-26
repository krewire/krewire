---
title: "Web UI Components & Design System"
description: "Comprehensive guide to Krewire UI (kui): zero-dependency Code Garden / Modern design tokens, 66-component catalog, and accessible Single-File Components (.kiw)."
date: "2026-11-09"
---

# Web UI Components & Design System

**Krewire UI (`kui`)** is a zero-dependency, Code Garden / Modern design system and Single-File Component library built natively for the Krewire Go ecosystem.

It combines clean, modern visual styling (subtle 1px borders, layered multi-stop ambient elevation shadows, modern glassmorphic card surfaces, and botanical emerald and cyan accents) with standard semantic HTML primitives and Go-first compilation.

> **Component-by-Component Documentation**: For dedicated pages, prop specifications, and live `.kiw` code examples for each of the 66 components, explore the [**Krewire UI Components Catalog**](/web/components/).

---

## 1. Architecture: KrewireCSS & Glassmorphic Design Tokens

Krewire UI is engineered for clarity, speed, and long-term sustainability:

1. **KrewireCSS Utility & Token Engine**:
   - Utility styling and design tokens are compiled natively by `github.com/krewire/ui/css` with tree-shaking.
   - Standard utility classes (`p-4`, `flex`, `items-center`, `rounded-xl`, `grid`, `gap-4`) work seamlessly across all components.
   - Glassmorphic card surfaces, subtle borders, layered elevation shadows, and light/dark themes are driven by CSS custom properties.
2. **Dual Authoring Surfaces (Go & .kiw)**:
   - Declarative Single-File Components (`.kiw`) compile directly into standard Go `html/template` renderers with fast build speeds.
   - Programmatic, type-safe Go widgets (`github.com/krewire/ui/web/widget`) allow backend services to compose layouts directly in Go.
3. **Package-Based Distribution**:
   - Distributed as standard Go modules (`github.com/krewire/ui/web/components`, `github.com/krewire/ui/css`) embedded via Go `embed.FS`.
   - Use `krew add ui/<Component>` when you want local source ownership for custom styling or markup.
4. **Clean Separation**:
   - Backend APIs and workers never pull in UI assets unless explicitly imported.

---

## 2. Design Philosophy

1. **Dual Authoring (Go + .kiw)**: Components can be authored and used interchangeably as programmatic Go widgets or declarative `.kiw` templates.
2. **Zero Runtime JavaScript Bloat**: Interactive components prioritize native browser primitives (`<details>`, `<summary>`, `<dialog>`, `<form>`). Framework-free vanilla JavaScript is used only where native browser events require it (such as closing menus on outside clicks).
3. **Clean Code Garden & Modern Visuals**:
   - **Subtle Modern Borders**: `1px solid var(--border)` (`#e2ded4` light / `#1c3a63` dark) for crisp boundary definition.
   - **Layered Multi-Stop Elevation Shadows**: `0 1px 2px`, `0 4px 6px`, `0 10px 15px` ambient shadows without harsh solid black offset blocks.
   - **Glassmorphic Card Surfaces**: Translucent surface backgrounds (`rgba(255, 255, 255, 0.78)` light / `rgba(17, 38, 70, 0.75)` dark) with `backdrop-filter: blur(12px)`.
   - **Vibrant Accent Palette**: Emerald green (`#39D353` primary / `#15803D` accent), sky blue info (`#0EA5E9`), amber warning (`#F59E0B`), and coral-rose error (`#F43F5E`).
   - **Full WCAG AA/AAA Compliance**: Colors and text contrast ratios pass strict accessibility audits.
4. **Deterministic Token Cascading**:
   Styles inherit from single-sourced CSS custom properties. Overriding a token at `:root` or on a container element instantly cascades down the DOM hierarchy.

---

## 3. Getting Started

### Method A: Adding the Component Package (Recommended)

Add Krewire UI to your project using `krew add`:

```bash
krew add github.com/krewire/ui
```

### Method B: Using Components in `.kiw` Templates

Import components directly in your `.kiw` files:

```html
<script>
  import { Button, Card, Navbar } from '@krewire/ui';
</script>

<Card title="Hello World">
  <Button variant="primary">Click Me</Button>
</Card>
```

### Method C: Local Source Customization (Opt-in)

To fork and edit individual components locally:

```bash
krew ui vendor Button
krew ui vendor Card
```

### Method D: Using Go `embed.FS` in Backend Applications

For Go backend services that serve components or styles dynamically:

```go
package main

import (
	"fmt"

	"github.com/krewire/ui/web/components"
	"github.com/krewire/ui/css"
)

func main() {
	// Access embedded filesystem containing all 66 .kiw components
	fs := components.FS

	// Load a specific component template
	buttonTemplate, err := components.Get("Button")
	if err != nil {
		panic(err)
	}

	// Access canonical CSS stylesheet
	css := styles.CSS
	fmt.Printf("Loaded Button template (%d bytes) and CSS (%d bytes)\n", len(buttonTemplate), len(css))
}
```

### Linking the Design System Stylesheet

Include the canonical stylesheet containing design tokens, base resets, and layout primitives in your HTML `<head>`:

```html
<link rel="stylesheet" href="/styles/krewire-ui.css">
```

---

## 4. Design Tokens System (`krewire-ui.css`)

Krewire UI defines standardized semantic design tokens using CSS custom properties:

### Semantic Colors
```css
:root {
  --primary: #39D353;           /* Vivid emerald green */
  --primary-content: #06130B;   /* High-contrast deep carbon text */
  --primary-hover: #2FC449;
  --secondary: #FFFFFF;         /* Surface secondary with primary border */
  --secondary-content: #111613;
  --accent: #15803D;            /* Deep emerald brand accent */
  --accent-content: #FFFFFF;
  --success: #22C55E;
  --warning: #F59E0B;           /* Amber warning */
  --error: #F43F5E;             /* Coral-rose error */
  --info: #0EA5E9;              /* Sky-blue info */
}
```

### Surfaces & Dark Mode Inversion
```css
:root {
  --bg: #FAF8F4;                /* Base alabaster cream */
  --bg-2: #f2ede4;              /* Subtle elevated surface */
  --bg-3: #e8e2d5;              /* Bordered card container */
  --fg: #0B1F3B;                /* Primary midnight navy text */
  --muted: #57677d;             /* Secondary descriptive text */
  --border: #e2ded4;            /* Modern subtle border */
  --surface-glass: rgba(255, 255, 255, 0.78);
  --border-glass: rgba(226, 222, 212, 0.75);
}

:root[data-theme="dark"], html[data-theme="dark"], .dark {
  --bg: #0B1F3B;                /* Midnight navy background */
  --bg-2: #112646;              /* Elevated dark surface */
  --bg-3: #1a3865;              /* Dark card background */
  --fg: #FAF8F4;                /* High-contrast cream text */
  --muted: #9ab0ce;             /* Muted light text */
  --border: #1c3a63;            /* Modern dark border */
  --surface-glass: rgba(17, 38, 70, 0.75);
  --border-glass: rgba(255, 255, 255, 0.08);
}
```

### Modern Elevation & Glassmorphism
```css
:root {
  --shadow-sm: 0 1px 2px 0 rgba(11, 31, 59, 0.05);
  --shadow: 0 1px 3px 0 rgba(11, 31, 59, 0.08), 0 1px 2px -1px rgba(11, 31, 59, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(11, 31, 59, 0.08), 0 2px 4px -2px rgba(11, 31, 59, 0.04);
  --shadow-lg: 0 10px 15px -3px rgba(11, 31, 59, 0.08), 0 4px 6px -4px rgba(11, 31, 59, 0.03);
  --radius: 14px;
}

:root[data-theme="dark"], html[data-theme="dark"], .dark {
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.5);
  --shadow-md: 0 6px 10px -2px rgba(0, 0, 0, 0.55);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.6);
  --pop-shadow: 4px 4px 0px var(--primary);
  --pop-shadow-lg: 6px 6px 0px var(--primary);
}
```

### Spacing & Typography Scale

- **Grid Spacing**: Built on a 4px/8px incremental scale (`--ui-space-1: 4px`, `--ui-space-2: 8px`, `--ui-space-4: 16px`, `--ui-space-6: 24px`, `--ui-space-8: 32px`).
- **Typography Scale**:
  - Micro / Labels: `--ui-text-xs` (`11px`), `--ui-text-sm` (`13px`).
  - Body: `--ui-text-base` (`14.5px` / `0.9rem`).
  - Headings: `--ui-text-lg` (`17px`), `--ui-text-xl` (`20px`), `--ui-text-2xl` (`24px`), `--ui-text-3xl` (`30px`), `--ui-text-4xl` (`36px`).

---

## 5. Complete 66-Component Catalog

Krewire UI includes 66 Single-File Components divided into 7 functional categories:

### 5.1 Navigation & Structure
- `<Navbar />`: Main responsive header with brand logo, nav links, and mobile drawer trigger.
- `<NavMenu />`: Accessible navigation bar with interactive dropdown support.
- `<Sidebar />`: Collapsible sidebar navigation for documentation and dashboard portals.
- `<Breadcrumb />`: Hierarchical page breadcrumb navigation.
- `<BreadcrumbItem />`: Individual item within a breadcrumb trail.
- `<Tabs />`: Accessible content switcher supporting persistent active states.
- `<Pagination />`: Numbered pagination bar with next/prev buttons.
- `<Drawer />`: Smooth sliding overlay panel for mobile navigation.
- `<Hamburger />`: Animated 3-line hamburger menu toggle button.
- `<Brand />`: Scalable ecosystem logo and version badge.
- `<Head />`: Canonical `<head>` metadata and stylesheet injector.
- `<Header />`: Sectional page banner header.
- `<Footer />`: Comprehensive multi-column site footer with copyright and links.

### 5.2 Actions & Buttons
- `<Button />`: Core interactive button supporting `primary`, `secondary`, `accent`, `outline`, and `ghost` variants.
- `<ButtonGroup />`: Grouped button set with connected borders and segment controls.
- `<Dropdown />`: Accessible dropdown built on native `<details>` and `<summary>` elements.
- `<ActionMenu />`: Compact contextual action menu for table rows and card headers.
- `<Link />`: Styled hyperlink with underline transitions and target safety.
- `<Toggle />`: Interactive toggle button for switching binary states.
- `<ThemeSwitch />`: Light/dark mode toggle button with localStorage persistence.
- `<LangSwitch />`: Language picker toggle for i18n applications.

### 5.3 Feedback & Status
- `<Alert />`: Contextual notification banner supporting `info`, `success`, `warning`, and `error` states.
- `<Banner />`: Full-width announcement bar with dismiss trigger.
- `<Toast />`: Lightweight transient notification toast with auto-hide support.
- `<Badge />`: Compact micro-indicator badge with color variants.
- `<Tag />`: Removable or selectable keyword tag.
- `<Progress />`: Determinate and indeterminate loading bar.
- `<Spinner />`: Accessible animated SVG loader spinner.
- `<Skeleton />`: Shimmer placeholder for content loading states.
- `<Empty />`: Empty-state placeholder with icon, message, and call-to-action button.
- `<Callout />`: Bordered informative callout for technical documentation.

### 5.4 Data Display & Content
- `<Card />`: Elevated container with header, media, body, and footer slots.
- `<Stat />`: Metric KPI display with trend direction indicators (`up`, `down`, `neutral`).
- `<Table />`: Responsive data table with striped, bordered, and hover states.
- `<Accordion />`: Expandable/collapsible content accordion with keyboard navigation.
- `<Collapse />`: Single collapsible content container.
- `<Timeline />`: Sequential vertical activity event stream.
- `<CodeWindow />`: macOS-style window with traffic lights and copy-to-clipboard button.
- `<Terminal />`: Compact single-line command preview terminal.
- `<Code />`: Inline styled monospace code token.
- `<Avatar />`: User profile picture with fallback initials.
- `<Kbd />`: Keyboard shortcut visual indicator.
- `<Divider />`: Visual horizontal or vertical separator with optional label.
- `<Heading />`: Semantic heading wrapper (`h1` through `h6`) with consistent typography.
- `<Text />`: Typography wrapper for body text, leads, and muted descriptions.
- `<List />`: Semantic styled unordered and ordered list.
- `<Ecosystem />`: Interactive grid visualizing the Krewire 10-repository architecture.

### 5.5 Forms & Inputs
- `<Form />`: Accessible form wrapper with submit handling and method spoofing.
- `<Input />`: Standard text input with floating label or inline label.
- `<SearchInput />`: Dedicated search box with search icon and clear button.
- `<Select />`: Native styled dropdown select.
- `<Textarea />`: Multi-line text field with auto-resize support.
- `<Checkbox />`: High-contrast accessible checkbox.
- `<Radio />`: Single-selection radio button.
- `<Slider />`: Range slider with numeric value bubble.

### 5.6 Overlays & Dialogs
- `<Modal />`: Accessible modal dialog utilizing native `<dialog>` element.
- `<Popover />`: Floating contextual popover container.
- `<Tooltip />`: Hover and focus informative tooltip.

### 5.7 Layout Primitives
- `<Container />`: Fixed-width or responsive centered page container.
- `<Box />`: Generic layout box with padding and border tokens.
- `<Flex />`: Flexible flexbox layout wrapper.
- `<Grid />`: CSS Grid container with configurable columns and gap tokens.
- `<HStack />`: Horizontal flex layout with uniform spacing.
- `<VStack />`: Vertical flex layout with uniform spacing.
- `<Stack />`: Directional stack with configurable gap.
- `<Section />`: Full-width semantic page section.
- `<SideMenu />`: Navigational drawer menu for administrative sidebars.

---

## 6. Deep Dive: Key Components & Code Examples

### 6.1 Button (`Button.kiw`)

The `<Button />` component handles both standard buttons and link buttons:

```html
<!-- Primary action button -->
<Button variant="primary" size="md">
  Deploy Workload
</Button>

<!-- Link styled as button with icon -->
<Button href="/docs" variant="outline" size="sm" icon="📖">
  Read Documentation
</Button>

<!-- Destructive action with custom onClick -->
<Button variant="accent" size="sm" onClick="confirmDelete()">
  Delete Environment
</Button>
```

Supported props:

- `variant`: `primary`, `secondary`, `accent`, `outline`, `ghost` (default: `primary`).
- `size`: `sm`, `md`, `lg` (default: `md`).
- `href`: When provided, renders an accessible `<a>` tag styled as a button.
- `icon`: Prepend icon or emoji string.
- `iconRight`: Append icon or emoji string.
- `disabled`: Disables user interaction.

### 6.2 Card (`Card.kiw`)

The `<Card />` component provides a structured, elevated surface:

```html
<Card title="Database Cluster" subtitle="PostgreSQL 17.2 · Production" badge="Healthy">
  <div class="space-y-3">
    <p>Storage utilization: <strong>42% (84 GB / 200 GB)</strong></p>
    <Progress value="42" max="100" />
  </div>
  <div slot="footer" class="flex justify-end gap-2">
    <Button variant="ghost" size="sm">Logs</Button>
    <Button variant="outline" size="sm">Backup Now</Button>
  </div>
</Card>
```

### 6.3 Modal Dialog (`Modal.kiw`)

Built on the native HTML `<dialog>` element for robust accessibility:

```html
<!-- Trigger Button -->
<Button variant="primary" onClick="document.getElementById('deploy-modal').showModal()">
  Launch Modal
</Button>

<!-- Native Dialog Component -->
<Modal id="deploy-modal" title="Confirm Deployment">
  <div slot="body">
    <p>Are you sure you want to deploy version <strong>v1.4.0</strong> to production?</p>
  </div>
  <div slot="actions">
    <Button variant="ghost" onClick="document.getElementById('deploy-modal').close()">
      Cancel
    </Button>
    <Button variant="primary" onClick="executeDeploy()">
      Confirm & Deploy
    </Button>
  </div>
</Modal>
```

Key accessibility features:

- Pressing `Escape` automatically closes the dialog.
- Background backdrop click dismisses the dialog.
- Focus is trapped within the active dialog until closed.

### 6.4 Metrics & KPI Stat (`Stat.kiw`)

Displays key numeric statistics with trend arrows:

```html
<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
  <Stat label="Total Requests" value="4.8M" change="+12.4%" trend="up" subtitle="vs last week" />
  <Stat label="Avg Latency" value="1.2ms" change="-0.4ms" trend="up" subtitle="p99 response" />
  <Stat label="Error Rate" value="0.001%" change="0.0%" trend="neutral" subtitle="Zero downtime" />
</div>
```

### 6.5 Code Window & Terminal (`CodeWindow.kiw` & `Terminal.kiw`)

Renders macOS-style code blocks with copy buttons:

```html
<Terminal command="krew init --site my-portal" />

<CodeWindow title="main.go" language="go">
package main

import "pkg.krewire.com/go/web"

func main() {
    app := web.New()
    app.Get("/", func(c *web.Context) error {
        return c.String("Hello from Krewire!")
    })
    app.Run(":8080")
}
</CodeWindow>
```

---

## 7. Programmatic Go API

For backend services that generate UI dynamically or build server-rendered dashboards in Go-first code, use the Layer 2 `ui` library:

```go
package main

import (
	"fmt"

	ui "github.com/krewire/ui/web/core"
)

func main() {
	// Initialize default registry with standard Go components
	reg := ui.Default()

	// Render a Badge component programmatically
	html, err := reg.Render("Badge", ui.Badge{
		Text:    "v0.2.3",
		Variant: "primary",
	})
	if err != nil {
		panic(err)
	}

	fmt.Println(string(html))
}
```

### Composing Layouts with `AppBuilder`

```go
builder := ui.NewAppBuilder()
builder.SetTitle("Dashboard · Krewire")
builder.SetTheme(ui.DarkTheme())

builder.AddHeader(ui.Header{
    Brand: "Krewire Cloud",
})

builder.AddCard(ui.Card{
    Title: "Cluster Status",
    Body:  "All 6 worker nodes operational.",
})

pageHTML := builder.Build()
```

---

## 8. Accessibility & Engineering Best Practices

- **Semantic Landmark Roles**: All structural components (`<Navbar>`, `<Sidebar>`, `<Footer>`, `<Section>`) emit standard HTML5 landmarks (`<nav>`, `<aside>`, `<footer>`, `<section>`).
- **Accessible Dropdowns**: Dropdown menus use native `<details>` and `<summary>` elements, remaining functional even when JavaScript is disabled.
- **Focus Rings**: All interactive elements feature a high-contrast focus outline (`outline: 3px solid var(--primary); outline-offset: 2px`).
- **Reduced Motion**: All pop animations honor `prefers-reduced-motion: reduce`, ensuring smooth experiences for sensitive users.
- **Go-First Compilation**: Applications embedding Krewire UI compile with `CGO_ENABLED=0` to standalone static binaries.
