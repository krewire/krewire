---
title: "UI Components Catalog"
description: "Comprehensive reference catalog for all 66 Krewire UI Code Garden / Modern Single-File Components (.kiw)."
date: "2026-11-09"
---

# Krewire UI Components Catalog

Welcome to the **Krewire UI (`kui`) Components Catalog**.

Krewire UI provides **66 accessible, zero-dependency, Code Garden / Modern components** built natively for the Krewire ecosystem. Components can be imported as versioned packages (`@krewire/ui`), used as typed Go widgets, or ejected locally if full source customization is required.

---

## Live Previews

Seven core components have an interactive preview: [`Button`](/web/components/button), [`Badge`](/web/components/badge), [`Input`](/web/components/input), [`Card`](/web/components/card), [`Modal`](/web/components/modal), [`Tabs`](/web/components/tabs), and [`Alert`](/web/components/alert). Each page shows the real component in light and dark themes with variant and size toggles, and the [component playground](/web/) shows all seven together.

---

## Component Categories

### Navigation & Structure

- [**`<Navbar />`**](/web/components/navbar) — Main application header with brand logo, nav links, and drawer trigger.
- [**`<NavMenu />`**](/web/components/nav-menu) — Horizontal navigation menu with interactive dropdown menus.
- [**`<Sidebar />`**](/web/components/sidebar) — Collapsible sidebar navigation for documentation and dashboard workspaces.
- [**`<SideMenu />`**](/web/components/side-menu) — Vertical navigational list for administrative sidebars.
- [**`<Breadcrumb />`**](/web/components/breadcrumb) — Hierarchical navigation trail indicating current page location.
- [**`<BreadcrumbItem />`**](/web/components/breadcrumb-item) — Individual segment within a breadcrumb navigation trail.
- [**`<Tabs />`**](/web/components/tabs) — Accessible tabbed content switcher supporting persistent active states.
- [**`<Pagination />`**](/web/components/pagination) — Page navigation bar with previous, next, and numbered page links.
- [**`<Drawer />`**](/web/components/drawer) — Smooth sliding drawer panel for mobile navigation and overlays.
- [**`<Hamburger />`**](/web/components/hamburger) — Animated 3-line hamburger menu toggle button for mobile drawers.
- [**`<Brand />`**](/web/components/brand) — Ecosystem brand mark with logo icon and version badge.
- [**`<Head />`**](/web/components/head) — Document head injector for standard meta tags, OpenGraph, and favicon assets.
- [**`<Footer />`**](/web/components/footer) — Comprehensive multi-column footer with brand, navigation links, and copyright.

### Actions & Buttons

- [**`<Button />`**](/web/components/button) — Core interactive button supporting primary, secondary, accent, outline, and ghost variants.
- [**`<ButtonGroup />`**](/web/components/button-group) — Grouped button segment with unified borders and active states.
- [**`<Dropdown />`**](/web/components/dropdown) — Zero-dependency dropdown menu built on native details and summary elements.
- [**`<ActionMenu />`**](/web/components/action-menu) — Compact contextual dropdown action menu for table rows and cards.
- [**`<Link />`**](/web/components/link) — Accessible hyperlink with underline transitions and target security.
- [**`<Toggle />`**](/web/components/toggle) — Binary toggle switch for instant setting changes.
- [**`<ThemeSwitch />`**](/web/components/theme-switch) — Dark and light mode toggle button with localStorage persistence.
- [**`<LangSwitch />`**](/web/components/lang-switch) — Language selector switch for multi-lingual internationalized applications.

### Feedback & Status

- [**`<Alert />`**](/web/components/alert) — Contextual feedback banner supporting info, success, warning, and error states.
- [**`<Banner />`**](/web/components/banner) — Prominent top-level announcement bar with dismiss trigger.
- [**`<Toast />`**](/web/components/toast) — Transient notification toast banner with auto-dismiss timer.
- [**`<Badge />`**](/web/components/badge) — Compact pill badge with color variants for tags, counts, and status indicators.
- [**`<Tag />`**](/web/components/tag) — Removable or clickable keyword tag with color variants.
- [**`<Progress />`**](/web/components/progress) — Determinate and indeterminate progress bar indicator.
- [**`<Spinner />`**](/web/components/spinner) — Accessible animated SVG loader spinner for pending operations.
- [**`<Skeleton />`**](/web/components/skeleton) — Animated shimmer placeholder for asynchronous loading states.
- [**`<Empty />`**](/web/components/empty) — Empty-state placeholder with icon, message, and call-to-action button.
- [**`<Callout />`**](/web/components/callout) — Bordered callout container for documentation tips, warnings, and notes.

### Data Display & Content

- [**`<Card />`**](/web/components/card) — Elevated card surface with header, media, body, and footer slots.
- [**`<Stat />`**](/web/components/stat) — Key performance indicator card with numeric metrics and trend indicators.
- [**`<Table />`**](/web/components/table) — Responsive data table with striped, bordered, and hover highlight states.
- [**`<Accordion />`**](/web/components/accordion) — Expandable and collapsible content panels with keyboard accessibility.
- [**`<Collapse />`**](/web/components/collapse) — Collapsible single-panel container for toggling visibility.
- [**`<Timeline />`**](/web/components/timeline) — Chronological vertical activity and event timeline.
- [**`<CodeWindow />`**](/web/components/code-window) — macOS-style code preview window with traffic light buttons and copy action.
- [**`<Terminal />`**](/web/components/terminal) — Single-line interactive terminal preview with copy command button.
- [**`<Code />`**](/web/components/code) — Inline monospace code snippet with high contrast styling.
- [**`<Avatar />`**](/web/components/avatar) — User profile avatar displaying image with automatic fallback initials.
- [**`<Kbd />`**](/web/components/kbd) — Keyboard key visual indicator for shortcuts and command hotkeys.
- [**`<Divider />`**](/web/components/divider) — Horizontal or vertical separator line with optional text label.
- [**`<Heading />`**](/web/components/heading) — Semantic heading typography wrapper supporting h1 through h6.
- [**`<Text />`**](/web/components/text) — Typography wrapper for body paragraphs, lead text, and muted captions.
- [**`<List />`**](/web/components/list) — Styled unordered and ordered list container.
- [**`<Ecosystem />`**](/web/components/ecosystem) — Interactive grid component displaying Krewire's 10-repository architecture.

### Forms & Inputs

- [**`<Form />`**](/web/components/form) — Accessible form wrapper with method spoofing and submission states.
- [**`<Input />`**](/web/components/input) — Standard text input with floating label, error states, and helper text.
- [**`<SearchInput />`**](/web/components/search-input) — Search box with search icon and instant clear button.
- [**`<Select />`**](/web/components/select) — Native styled dropdown select input.
- [**`<Textarea />`**](/web/components/textarea) — Multi-line text input field with auto-resizing support.
- [**`<Checkbox />`**](/web/components/checkbox) — High-contrast accessible checkbox input with modern subtle border styling.
- [**`<Radio />`**](/web/components/radio) — Single-choice radio button with modern circular styling.
- [**`<Slider />`**](/web/components/slider) — Range slider input with numeric bubble value display.

### Overlays & Dialogs

- [**`<Modal />`**](/web/components/modal) — Accessible modal dialog built on the native HTML dialog element with glassmorphism support.
- [**`<Popover />`**](/web/components/popover) — Floating contextual popover container anchored to target elements.
- [**`<Tooltip />`**](/web/components/tooltip) — Accessible hover and focus informative tooltip.

### Layout Primitives

- [**`<Container />`**](/web/components/container) — Centered responsive page container maintaining standard max-width boundaries.
- [**`<Box />`**](/web/components/box) — Versatile layout box supporting modern border, padding, and soft elevation shadows.
- [**`<Flex />`**](/web/components/flex) — Flexible layout container with configurable direction, align, and justify.
- [**`<Grid />`**](/web/components/grid) — CSS Grid container with configurable columns and gap tokens.
- [**`<HStack />`**](/web/components/h-stack) — Horizontal flex container with uniform spacing between children.
- [**`<VStack />`**](/web/components/v-stack) — Vertical flex container with uniform spacing between children.
- [**`<Stack />`**](/web/components/stack) — Directional layout container with configurable gap spacing.
- [**`<Section />`**](/web/components/section) — Full-width semantic section wrapper with vertical padding tokens.

---

## Using Components

### In `.kiw` Templates
Import components by name:

```html
<script>
  import { Button, Card } from '@krewire/ui';
</script>
```

### In Go Code
Import the components package:

```go
import "github.com/krewire/ui/web/components"
```

### Local Customization (Opt-in)
To fork and edit a component locally in `./components/`:

```bash
krew ui vendor <ComponentName>
```

And link the canonical stylesheet in your layout `<head>`:

```html
<link rel="stylesheet" href="/styles/krewire-ui.css">
```
