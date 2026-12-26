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

Seven core components have an interactive preview: [`Button`](/ui/components/button), [`Badge`](/ui/components/badge), [`Input`](/ui/components/input), [`Card`](/ui/components/card), [`Modal`](/ui/components/modal), [`Tabs`](/ui/components/tabs), and [`Alert`](/ui/components/alert). Each page shows the real component in light and dark themes with variant and size toggles, and the [component playground](https://krewire.com/ui/playground) shows all seven together.

---

## Component Categories

### Navigation & Structure

- [**`<Navbar />`**](/ui/components/navbar) — Main application header with brand logo, nav links, and drawer trigger.
- [**`<NavMenu />`**](/ui/components/nav-menu) — Horizontal navigation menu with interactive dropdown menus.
- [**`<Sidebar />`**](/ui/components/sidebar) — Collapsible sidebar navigation for documentation and dashboard workspaces.
- [**`<SideMenu />`**](/ui/components/side-menu) — Vertical navigational list for administrative sidebars.
- [**`<Breadcrumb />`**](/ui/components/breadcrumb) — Hierarchical navigation trail indicating current page location.
- [**`<BreadcrumbItem />`**](/ui/components/breadcrumb-item) — Individual segment within a breadcrumb navigation trail.
- [**`<Tabs />`**](/ui/components/tabs) — Accessible tabbed content switcher supporting persistent active states.
- [**`<Pagination />`**](/ui/components/pagination) — Page navigation bar with previous, next, and numbered page links.
- [**`<Drawer />`**](/ui/components/drawer) — Smooth sliding drawer panel for mobile navigation and overlays.
- [**`<Hamburger />`**](/ui/components/hamburger) — Animated 3-line hamburger menu toggle button for mobile drawers.
- [**`<Brand />`**](/ui/components/brand) — Ecosystem brand mark with logo icon and version badge.
- [**`<Head />`**](/ui/components/head) — Document head injector for standard meta tags, OpenGraph, and favicon assets.
- [**`<Footer />`**](/ui/components/footer) — Comprehensive multi-column footer with brand, navigation links, and copyright.

### Actions & Buttons

- [**`<Button />`**](/ui/components/button) — Core interactive button supporting primary, secondary, accent, outline, and ghost variants.
- [**`<ButtonGroup />`**](/ui/components/button-group) — Grouped button segment with unified borders and active states.
- [**`<Dropdown />`**](/ui/components/dropdown) — Zero-dependency dropdown menu built on native details and summary elements.
- [**`<ActionMenu />`**](/ui/components/action-menu) — Compact contextual dropdown action menu for table rows and cards.
- [**`<Link />`**](/ui/components/link) — Accessible hyperlink with underline transitions and target security.
- [**`<Toggle />`**](/ui/components/toggle) — Binary toggle switch for instant setting changes.
- [**`<ThemeSwitch />`**](/ui/components/theme-switch) — Dark and light mode toggle button with localStorage persistence.
- [**`<LangSwitch />`**](/ui/components/lang-switch) — Language selector switch for multi-lingual internationalized applications.

### Feedback & Status

- [**`<Alert />`**](/ui/components/alert) — Contextual feedback banner supporting info, success, warning, and error states.
- [**`<Banner />`**](/ui/components/banner) — Prominent top-level announcement bar with dismiss trigger.
- [**`<Toast />`**](/ui/components/toast) — Transient notification toast banner with auto-dismiss timer.
- [**`<Badge />`**](/ui/components/badge) — Compact pill badge with color variants for tags, counts, and status indicators.
- [**`<Tag />`**](/ui/components/tag) — Removable or clickable keyword tag with color variants.
- [**`<Progress />`**](/ui/components/progress) — Determinate and indeterminate progress bar indicator.
- [**`<Spinner />`**](/ui/components/spinner) — Accessible animated SVG loader spinner for pending operations.
- [**`<Skeleton />`**](/ui/components/skeleton) — Animated shimmer placeholder for asynchronous loading states.
- [**`<Empty />`**](/ui/components/empty) — Empty-state placeholder with icon, message, and call-to-action button.
- [**`<Callout />`**](/ui/components/callout) — Bordered callout container for documentation tips, warnings, and notes.

### Data Display & Content

- [**`<Card />`**](/ui/components/card) — Elevated card surface with header, media, body, and footer slots.
- [**`<Stat />`**](/ui/components/stat) — Key performance indicator card with numeric metrics and trend indicators.
- [**`<Table />`**](/ui/components/table) — Responsive data table with striped, bordered, and hover highlight states.
- [**`<Accordion />`**](/ui/components/accordion) — Expandable and collapsible content panels with keyboard accessibility.
- [**`<Collapse />`**](/ui/components/collapse) — Collapsible single-panel container for toggling visibility.
- [**`<Timeline />`**](/ui/components/timeline) — Chronological vertical activity and event timeline.
- [**`<CodeWindow />`**](/ui/components/code-window) — macOS-style code preview window with traffic light buttons and copy action.
- [**`<Terminal />`**](/ui/components/terminal) — Single-line interactive terminal preview with copy command button.
- [**`<Code />`**](/ui/components/code) — Inline monospace code snippet with high contrast styling.
- [**`<Avatar />`**](/ui/components/avatar) — User profile avatar displaying image with automatic fallback initials.
- [**`<Kbd />`**](/ui/components/kbd) — Keyboard key visual indicator for shortcuts and command hotkeys.
- [**`<Divider />`**](/ui/components/divider) — Horizontal or vertical separator line with optional text label.
- [**`<Heading />`**](/ui/components/heading) — Semantic heading typography wrapper supporting h1 through h6.
- [**`<Text />`**](/ui/components/text) — Typography wrapper for body paragraphs, lead text, and muted captions.
- [**`<List />`**](/ui/components/list) — Styled unordered and ordered list container.
- [**`<Ecosystem />`**](/ui/components/ecosystem) — Interactive grid component displaying Krewire's 10-repository architecture.

### Forms & Inputs

- [**`<Form />`**](/ui/components/form) — Accessible form wrapper with method spoofing and submission states.
- [**`<Input />`**](/ui/components/input) — Standard text input with floating label, error states, and helper text.
- [**`<SearchInput />`**](/ui/components/search-input) — Search box with search icon and instant clear button.
- [**`<Select />`**](/ui/components/select) — Native styled dropdown select input.
- [**`<Textarea />`**](/ui/components/textarea) — Multi-line text input field with auto-resizing support.
- [**`<Checkbox />`**](/ui/components/checkbox) — High-contrast accessible checkbox input with modern subtle border styling.
- [**`<Radio />`**](/ui/components/radio) — Single-choice radio button with modern circular styling.
- [**`<Slider />`**](/ui/components/slider) — Range slider input with numeric bubble value display.

### Overlays & Dialogs

- [**`<Modal />`**](/ui/components/modal) — Accessible modal dialog built on the native HTML dialog element with glassmorphism support.
- [**`<Popover />`**](/ui/components/popover) — Floating contextual popover container anchored to target elements.
- [**`<Tooltip />`**](/ui/components/tooltip) — Accessible hover and focus informative tooltip.

### Layout Primitives

- [**`<Container />`**](/ui/components/container) — Centered responsive page container maintaining standard max-width boundaries.
- [**`<Box />`**](/ui/components/box) — Versatile layout box supporting modern border, padding, and soft elevation shadows.
- [**`<Flex />`**](/ui/components/flex) — Flexible layout container with configurable direction, align, and justify.
- [**`<Grid />`**](/ui/components/grid) — CSS Grid container with configurable columns and gap tokens.
- [**`<HStack />`**](/ui/components/h-stack) — Horizontal flex container with uniform spacing between children.
- [**`<VStack />`**](/ui/components/v-stack) — Vertical flex container with uniform spacing between children.
- [**`<Stack />`**](/ui/components/stack) — Directional layout container with configurable gap spacing.
- [**`<Section />`**](/ui/components/section) — Full-width semantic section wrapper with vertical padding tokens.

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
