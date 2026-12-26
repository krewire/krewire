---
title: "Animations & Transitions"
description: "Declarative enter/leave transitions, scroll-reveal directives, repeat/delay controls, motion tokens, and CSS keyframes for Krewire Web UI."
date: "2026-12-27"
---

# Animations & Transitions

Krewire Web UI provides declarative enter/leave transitions, scroll-triggered reveals, motion tokens, and utility keyframes — with automatic `prefers-reduced-motion` support and zero external animation libraries.

---

## Enter & Leave Transitions

Pair `show` with `animate:enter` and `animate:leave` to smoothly animate visibility changes:

```html
<button type="button" class="btn btn-primary btn-sm" @click="open = !open">
  Toggle panel
</button>

<div show="open"
     animate:enter="enter"
     animate:enter.duration="320"
     animate:leave="leave"
     animate:leave.duration="220">
  <div class="alert alert-info">Animated panel</div>
</div>
```

On show, KrewireTS applies `.enter-from` → `.enter-to`. On hide, it applies `.leave-from` → `.leave-to` and hides the element once complete.

---

## Scroll Reveal, Delay & Repeat

Attach `animate:onscroll` directly to a real DOM element (such as `<div>` or `<section>` wrapping a `<Card>`):

```html
<div animate:onscroll="zoom-in"
     animate:onscroll.duration="500"
     animate:delay="180"
     animate:repeat
     animate:repeat.delay="1400">
  <Card>Loops continuously after initial delay</Card>
</div>

<!-- Repeat a fixed number of times -->
<div animate:onscroll="fade-in" animate:delay="200" animate:repeat="3">
  Runs 3 times
</div>
```

Built-in presets: `fade-in`, `zoom-in`, `slide-left`, `slide-right`.

---

## Motion Tokens & Keyframes

| Token | Value |
| --- | --- |
| `--duration-fast` | `150ms` |
| `--duration-normal` | `200ms` |
| `--duration-slow` | `300ms` |
| `--ease-standard` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |

Built-in keyframes: `fade-in`, `fade-out`, `zoom-in`, `zoom-out`, `pop-in`, `pop-out`, `pulse`, and `spin`.

---

## Directive Reference

| Attribute | Default | Description |
| --- | --- | --- |
| `animate:enter` | `enter` | Base class applied while entering (pairs with `-from`/`-to`). |
| `animate:enter.duration` | `260` | Enter transition duration in milliseconds. |
| `animate:enter.delay` | `0` | Delay before the enter transition begins (ms). |
| `animate:enter.from` / `.to` | `enter-from` / `enter-to` | Custom start and end class names for enter transitions. |
| `animate:leave` | `leave` | Base class applied while leaving; hides element on completion. |
| `animate:leave.duration` | `200` | Leave transition duration in milliseconds. |
| `animate:onscroll` | `fade-up` | Scroll-reveal preset (`fade-in`, `zoom-in`, `slide-left`, `slide-right`). |
| `animate:onscroll.duration` | `550` | Scroll-reveal transition duration in milliseconds. |
| `animate:onscroll.delay` | `0` | Stagger delay before revealing when intersecting (ms). |
| `animate:onscroll.threshold` | `0.08` | Intersection ratio (`0`–`1`) required to trigger reveal. |
| `animate:onscroll.once` | `true` | Set to `false` to replay when scrolling back into view. |
| `animate:delay` | `0` | Shared delay (ms) before enter, leave, or scroll-reveal starts. |
| `animate:repeat` | `false` | Loop continuously (`animate:repeat`, `"true"`, `"infinite"`) or fixed count (`"3"`). |
| `animate:repeat.delay` | `delay` / `1200` | Pause duration (ms) between repeat cycles. |

---

## Programmatic API

Trigger the same transitions from JavaScript using the Promise-based runtime helpers:

```js
await window.krewire.enter('#drawer', { duration: 280 });
await window.krewire.leave('#drawer', { duration: 200 });
```

For the interactive live playground, visit [Web UI Playground](/web/#animations).
