---
title: "Data Reaktif & Direktif"
description: "State reaktif deklaratif aman CSP, direktif (data, init, text, html, show, if, for, model, bind, on, effect, ref, cloak), modifier, dan store global."
date: "2026-12-27"
---

# Data Reaktif & Direktif

Krewire Web UI menyertakan runtime reaktif ringan yang aman untuk CSP dan dikompilasi otomatis ke dalam bundle (`krewire.js`). Ekspresi dievaluasi oleh parser internal **tanpa `eval` maupun `new Function`**, sehingga kompatibel penuh dengan kebijakan `script-src 'self'`.

---

## Pratinjau Langsung

Coba state reaktif, binding dua arah `model`, rendering kondisional, dan binding dinamis `:disabled` / `:class` langsung di bawah ini:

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
<div class="flex items-center justify-between gap-2"><span class="badge badge-info">model + show + bind</span><span class="badge badge-success" show="ready">Siap</span><span class="badge badge-warning" show="!ready">Draf</span></div>
<input class="form-input" type="text" model.trim="name" placeholder="Ketik nama Anda" aria-label="Nama">
<div class="flex items-center justify-between gap-2 text-xs">
<span>Halo, <strong text="name || 'Tamu'">Krewire</strong></span>
<label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" model="ready" checked> Siap</label>
</div>
<button type="button" class="btn btn-primary btn-sm" :disabled="!ready">Terbitkan</button>
</div></div>
</div>
<div class="card"><div class="card-body">
<div class="flex items-center justify-between gap-2"><span class="badge badge-success">template for + model</span><span class="text-xs font-mono text-muted" text="items.length + ' item'">3 item</span></div>
<div class="flex flex-wrap gap-2">
<template for="(item, i) in items"><span class="badge badge-neutral" text="(i + 1) + '. ' + item"></span></template>
</div>
<div class="flex gap-2">
<input class="form-input flex-1" type="text" model.trim="newItem" placeholder="Tambah item lalu tekan Enter" on:keydown.enter.prevent="newItem && (items.push(newItem), newItem = '')" aria-label="Item baru">
<button type="button" class="btn btn-secondary btn-sm" on:click="newItem && (items.push(newItem), newItem = '')">Tambah</button>
</div>
</div></div>
</div>

---

## Scope & Siklus Hidup

Pasang `data` pada elemen kontainer untuk membuat scope reaktif. Elemen `data` bersarang membentuk scope turunan yang independen.

```html
<div data="{ count: 0, open: false }" init="count = 1">
  <button type="button" on:click="count++">Tambah</button>
  <span text="count">1</span>
</div>
```

Untuk factory yang dapat digunakan ulang atau store global bersama, daftarkan melalui `window.krewire`:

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

## Referensi Direktif

| Direktif | Contoh | Fungsi |
| --- | --- | --- |
| `data` | `data="{ open: false }"` | Membuat scope reaktif dari literal objek atau nama factory terdaftar. |
| `init` | `init="count = 1"` | Menjalankan ekspresi sekali saat scope diinisialisasi (juga memanggil `scope.init()` jika ada). |
| `text` | `text="user.name"` | Mengubah `textContent` secara reaktif (aman XSS). |
| `html` | `html="rendered"` | Mengubah `innerHTML` secara reaktif untuk markup tepercaya. |
| `show` | `show="open"` | Mengatur visibilitas `display`; otomatis memicu `animate:enter` / `animate:leave` bila tersedia. |
| `if` | `<template if="ready">…</template>` | Memasang atau melepas node DOM di dalam `<template>` secara kondisional. |
| `for` | `<template for="(item, i) in items">…</template>` | Mengulang node DOM untuk array atau angka (indeks default `$index`). |
| `model` | `model.trim="name"` | Binding dua arah untuk `<input>`, `<textarea>`, `<select>`, checkbox, dan radio. |
| `bind:*` / `:*` | `:disabled="!ready"`, `:class="{ active: on }"` | Mengikat atribut, string/peta kelas, atau objek style secara reaktif. |
| `on:*` / `@*` | `on:click.prevent="save()"`, `@keydown.enter="submit()"` | Mendaftarkan event listener dengan modifier opsional. |
| `effect` | `effect="console.log(count)"` | Menjalankan ulang ekspresi setiap kali properti yang direferensikan berubah. |
| `ref` | `ref="input"` | Mengekspos elemen sebagai `$refs.input` di dalam scope. |
| `cloak` | `cloak` | Dihapus otomatis setelah scope diinisialisasi. |

Semua direktif juga mendukung prefix opsional `data-` (mis. `data-show`, `data-model`).

---

## Modifier Event & Model

### Modifier `on:*` / `@*`

- **Alur**: `.prevent`, `.stop`, `.once`, `.self`, `.outside`
- **Target**: `.window`, `.document`
- **Tombol keyboard**: `.enter`, `.escape` / `.esc`, `.tab`, `.space`, `.up` / `.arrow-up`, `.down` / `.arrow-down`, `.left` / `.arrow-left`, `.right` / `.arrow-right`
- **Tombol sistem**: `.ctrl`, `.shift`, `.alt`, `.meta`

### Modifier `model`

- `.lazy` — sinkron saat event `change`, bukan `input`
- `.trim` — menghapus spasi di awal dan akhir teks
- `.number` — mengonversi nilai tak kosong dengan `Number(...)`

---

## Properti Magic Scope

Tersedia di dalam ekspresi direktif pada setiap scope `data`:

| Properti | Fungsi |
| --- | --- |
| `$el` | Elemen DOM saat ini (atau root scope di dalam `init`). |
| `$event` | Objek event asli di dalam handler `on:*` / `@*`. |
| `$refs` | Peta elemen turunan yang ditandai dengan `ref`. |
| `$store` | Store reaktif global yang didaftarkan melalui `window.krewire.store(...)`. |
| `$watch(prop, cb)` | Memanggil `cb(newValue, oldValue)` setiap kali `prop` berubah. |
| `$nextTick(cb)` | Menjadwalkan `cb` setelah microtask flush reaktif saat ini. |
| `$dispatch(name, detail)` | Memancarkan `CustomEvent` dengan `bubbles` dan `composed`. |
