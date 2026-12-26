---
title: "Reactive Data & Directives"
description: "Declarative CSP-safe reactive state, directives (data, init, text, html, show, if, for, model, bind, on, effect, ref, cloak), modifiers, and global stores."
date: "2026-12-27"
---

# Reactive Data & Directives

Krewire Web UI ships a lightweight, CSP-safe reactive runtime compiled with your assets (`krewire.js`). Expressions run through a built-in parser with **zero `eval` and zero `new Function`**, so it works under strict `script-src 'self'` policies.

---

## Live Preview

Try reactive state, two-way `model` binding, conditional rendering, and dynamic `:disabled` / `:class` bindings directly below:

<div class="flex flex-col gap-4" data="{ count: 1, name: 'Krewire', role: 'builder', ready: true, items: ['Tokens', 'Directives', 'Components'], newItem: '' }">
<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
<div class="card"><div class="card-body">
<div class="flex items-center justify-between gap-2"><span class="badge badge-primary">data + on:click + text</span><span class="text-xs font-mono text-muted">count</span></div>
<div class="flex items-center justify-between gap-3 p-3 rounded-lg bg-bg-2 border border-border">
<button type="button" class="btn btn-outline btn-sm" on:click="count = Math.max(0, count - 1)">-</button>
<span class="text-2xl font-black font-mono tabular-nums" text="count">1</span>
<button type="button" class="btn btn-primary btn-sm" on:click="count = count + 1">+</button>
</div>
</div></div>
<div class="card"><div class="card-body">
<div class="flex items-center justify-between gap-2"><span class="badge badge-info">model + show + bind</span><span class="badge badge-success" show="ready">Ready</span><span class="badge badge-warning" show="!ready">Draft</span></div>
<input class="form-input" type="text" model.trim="name" placeholder="Type your name" aria-label="Name">
<div class="flex items-center justify-between gap-2 text-xs">
<span>Hello, <strong text="name || 'Guest'">Krewire</strong></span>
<label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" model="ready" checked> Ready</label>
</div>
<button type="button" class="btn btn-primary btn-sm" :disabled="!ready">Publish</button>
</div></div>
</div>
<div class="card"><div class="card-body">
<div class="flex items-center justify-between gap-2"><span class="badge badge-success">template for + model</span><span class="text-xs font-mono text-muted" text="items.length + ' items'">3 items</span></div>
<div class="flex flex-wrap gap-2">
<template for="(item, i) in items"><span class="badge badge-neutral" text="(i + 1) + '. ' + item"></span></template>
</div>
<div class="flex gap-2">
<input class="form-input flex-1" type="text" model.trim="newItem" placeholder="Add an item and press Enter" on:keydown.enter.prevent="newItem && (items.push(newItem), newItem = '')" aria-label="New item">
<button type="button" class="btn btn-secondary btn-sm" on:click="newItem && (items.push(newItem), newItem = '')">Add</button>
</div>
</div></div>
</div>

---

## Scopes & Lifecycle

Attach `data` to any container element to create a reactive scope. Nested `data` elements form independent child scopes.

```html
<div data="{ count: 0, open: false }" init="count = 1">
  <button type="button" on:click="count++">Increment</button>
  <span text="count">1</span>
</div>
```

For reusable factories or shared global state, register via `window.krewire`:

```js
window.krewire.data('counter', () => ({ count: 0, step: 1 }));
window.krewire.store('session', { user: 'alice', theme: 'dark' });
```

```html
<div data="counter">
  <span text="$store.session.user"></span>
  <button type="button" on:click="count += step">+</button>
</div>
```

---

## Directive Reference

| Directive | Example | Purpose |
| --- | --- | --- |
| `data` | `data="{ open: false }"` | Creates a reactive scope from an object literal or registered factory name. |
| `init` | `init="count = 1"` | Runs an expression once when the scope initializes (also calls `scope.init()` if present). |
| `text` | `text="user.name"` | Sets `textContent` reactively (XSS-safe). |
| `html` | `html="rendered"` | Sets `innerHTML` reactively for trusted markup. |
| `show` | `show="open"` | Toggles `display` visibility; automatically triggers `animate:enter` / `animate:leave` when present. |
| `if` | `<template if="ready">…</template>` | Conditionally mounts or unmounts DOM nodes inside a `<template>`. |
| `for` | `<template for="(item, i) in items">…</template>` | Renders repeated DOM nodes for an array or number (defaults index to `$index`). |
| `model` | `model.trim="name"` | Two-way binding for `<input>`, `<textarea>`, `<select>`, checkbox, and radio controls. |
| `bind:*` / `:*` | `:disabled="!ready"`, `:class="{ active: on }"` | Binds attributes, class strings/maps, or style objects reactively. |
| `on:*` / `@*` | `on:click.prevent="save()"`, `@keydown.enter="submit()"` | Registers event listeners with optional modifiers. |
| `effect` | `effect="console.log(count)"` | Re-runs an expression whenever any referenced property changes. |
| `ref` | `ref="input"` | Exposes the element as `$refs.input` inside the scope. |
| `cloak` | `cloak` | Removed automatically once the scope initializes (prevents unstyled flash). |

All directives also accept the optional `data-` prefix (e.g. `data-show`, `data-model`).

---

## Event & Model Modifiers

### `on:*` / `@*` Modifiers

- **Flow**: `.prevent`, `.stop`, `.once`, `.self`, `.outside`
- **Targets**: `.window`, `.document`
- **Keyboard keys**: `.enter`, `.escape` / `.esc`, `.tab`, `.space`, `.up` / `.arrow-up`, `.down` / `.arrow-down`, `.left` / `.arrow-left`, `.right` / `.arrow-right`
- **System keys**: `.ctrl`, `.shift`, `.alt`, `.meta`

### `model` Modifiers

- `.lazy` — syncs on `change` instead of `input`
- `.trim` — trims leading/trailing whitespace
- `.number` — coerces non-empty values with `Number(...)`

---

## Magic Scope Properties

Available inside directive expressions within any `data` scope:

| Property | Purpose |
| --- | --- |
| `$el` | Current DOM element (or scope root inside `init`). |
| `$event` | Native event object inside `on:*` / `@*` handlers. |
| `$refs` | Map of descendant elements marked with `ref`. |
| `$store` | Global reactive stores registered via `window.krewire.store(...)`. |
| `$watch(prop, cb)` | Calls `cb(newValue, oldValue)` whenever `prop` changes. |
| `$nextTick(cb)` | Schedules `cb` after the current reactive flush microtask. |
| `$dispatch(name, detail)` | Dispatches a bubbling, composed `CustomEvent`. |
