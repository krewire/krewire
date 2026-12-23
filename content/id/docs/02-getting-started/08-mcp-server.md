---
title: "Server Model Context Protocol (MCP)"
description: "Hubungkan agen coding AI ke dokumentasi Krewire, katalog komponen UI, dan manifes ekosistem melalui server MCP remote, atau periksa workspace Anda sendiri dengan krew mcp."
tags:
  - mcp
  - ai
  - agents
  - ide
---

# Server Model Context Protocol (MCP)

Krewire menyediakan dua server Model Context Protocol yang terpisah. Keduanya menjawab pertanyaan berbeda dan tidak berbagi tool:

| | MCP dokumentasi remote | MCP pengembang lokal |
|---|---|---|
| Lokasi | Di-host di `https://krewire.com/mcp` | Di mesin Anda: `krew mcp` |
| Yang diketahui | Dokumentasi resmi (EN/ID), katalog komponen UI `.kiw`, manifes ekosistem, aturan arsitektur, templat scaffolding | Workspace Anda saat ini: bentuk proyek, rute, metrik, tes, quality gate |
| Transport | HTTP+SSE (`GET /mcp` with `Accept: text/event-stream`, legacy `/mcp/sse`), JSON-RPC stateless lewat HTTP (`POST /mcp`) | stdio (`krew mcp --stdio`) atau HTTP lokal |
| Nama tool | `search_docs`, `get_doc`, … (tercantum di bawah) | Tool `krew_*` (misalnya `krew_inspect_project`, `krew_verify`) |
| Batasan | Hanya-baca; tidak dapat melihat kode Anda; pencarian bersifat leksikal | Hanya melihat workspace tempat ia dijalankan; memerlukan `krew` terpasang |

Halaman ini mendokumentasikan server **remote**. Server lokal dijelaskan oleh `krew mcp --help` dan [referensi CLI](/id/docs/cli-reference/commands).

---

## 1. Menghubungkan klien

### Cursor (`.cursor/mcp.json`) dan Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "krewire": {
      "url": "https://krewire.com/mcp"
    }
  }
}
```

Konfigurasi Claude Desktop berada di `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS), `~/.config/Claude/claude_desktop_config.json` (Linux), atau `%APPDATA%\Claude\claude_desktop_config.json` (Windows).

Untuk menambahkan server workspace lokal di sebelahnya:

```json
{
  "mcpServers": {
    "krewire-local": {
      "command": "krew",
      "args": ["mcp", "--stdio"]
    }
  }
}
```

### Endpoint dan versi protokol

| Endpoint | Metode | Fungsi |
|---|---|---|
| `/mcp/sse` | GET (`Accept: text/event-stream`) | Membuka sesi SSE. Event pertama adalah `endpoint` berisi `/mcp/message?sessionId=…`; respons tiba sebagai event `message`. |
| `/mcp/message?sessionId=…` | POST (`Content-Type: application/json`) | Mengirim satu pesan JSON-RPC untuk sesi tersebut. `202 Accepted` berarti respons sudah masuk antrean stream. |
| `/mcp/message` atau `/mcp` | POST | JSON-RPC stateless: respons menjadi body HTTP. Notifikasi dijawab `202`. `GET /mcp` dengan `Accept: text/event-stream` dijawab `405` (tidak ada stream yang dimulai server). |
| `/mcp/health` | GET | Liveness: `200` selama proses melayani permintaan; body melaporkan kesiapan dokumentasi dan penghitung sesi. |
| `/mcp/ready` | GET | Readiness: `200` hanya jika indeks dokumentasi selesai dibangun, selain itu `503`. |

`initialize` menegosiasikan versi protokol: server menjawab dengan versi yang diminta klien bila termasuk `2025-06-18`, `2025-03-26`, atau `2024-11-05`, dan dengan `2025-06-18` untuk lainnya.

---

## 2. Tool

Semua tool bersifat hanya-baca. Panggilan yang berhasil mengembalikan `isError: false`, objek bertipe di `structuredContent` (dijelaskan oleh `outputSchema` tool di `tools/list`), dan satu blok teks. Untuk tool berbentuk daftar, blok teks mempertahankan format lama (array JSON) bagi klien lama; klien baru sebaiknya membaca `structuredContent`.

| Tool | Argumen | `structuredContent` | Error umum |
|---|---|---|---|
| `search_docs` | `query` (wajib; kata atau `"frasa berkutip"`), `locale` (`en`, `id`, `all`; bawaan `en`), `limit` (1–20, bawaan 5) | `query`, `locale`, `limit`, `count`, `retrieval` (`lexical`), `index_status`, `results[]` berisi `path`, `clean_path`, `locale`, `title`, `description`, `tags`, `url`, `score`, `excerpt` | `invalid_arguments` (query kosong, locale salah, limit < 1), `resource_limit` (limit > 20, query > 256 karakter), `unavailable` (tidak ada indeks dokumentasi) |
| `get_doc` | `path` (wajib; `path` atau `clean_path` dari `list_docs`/`search_docs`, path `.md`, atau URL dokumentasi), `locale` (`en` atau `id`) | Halaman lengkap: `path`, `clean_path`, `locale`, `title`, `description`, `tags`, `content`, `url` | `not_found` (path tidak dikenal), `invalid_arguments`, `unavailable` |
| `list_docs` | `locale` (`en`, `id`, `all`; bawaan `en`) | `locale`, `count`, `index_status`, `documents[]` (metadata tanpa isi) | `invalid_arguments`, `unavailable` |
| `list_components` | `category` (opsional, tidak peka huruf besar-kecil) | `category`, `count`, `total`, `categories[]`, `catalog` (sumber, `ui_version`, `ui_revision`, `parity_verified`), `components[]` | `invalid_arguments` (kategori tidak dikenal; pesannya mencantumkan kategori yang valid) |
| `get_component` | `name` (wajib, tidak peka huruf besar-kecil) | Entri daftar (`name`, `category`, `description`, `file`, `props`, `defaults`, `dependencies`, `styles`, `script`, `preview`, `metadata_status`) ditambah `template`, `install`, `usage`, `required_components` | `not_found`, `invalid_arguments` |
| `get_ecosystem` | tidak ada | Manifes ekosistem: `manifest_version`, `last_verified`, `source_revision`, `inventory_source`, `disclosure_policy`, `repositories[]`, `layer_overrides[]`, `architecture_rules[]` | — |
| `get_architecture_rules` | tidak ada | `count`, `rules[]` (`id`, `pillar`, `title`, `description`, `enforcement`) | — |
| `check_layering_rule` | `from`, `to` (wajib; nama repositori atau paket dari manifes) | `allowed`, `from_repo`, `from_layer`, `to_repo`, `to_layer`, `explanation`, `rule` | `not_found` (nama tidak ada di manifes), `invalid_arguments` |
| `recommend_packages` | `goal` (wajib, teks bebas) | `goal`, `workload`, `scaffold_cmd`, `dev_cmd`, `build_cmd`, `go_modules[]`, `directory_tip`, `zero_config_note` | `invalid_arguments` |
| `generate_migration` | `table_name` (wajib; huruf, angka, `_`), `migration_name` (opsional) | `table_name`, `migration_name`, `template` (kode Go) | `invalid_arguments` |
| `scaffold_project_config` | `template` (`app`, `site`, `book`, `cli`, `worker`, `service`, `gateway`, `infra`; bawaan `site`), `name` | `project_name`, `workload`, `content` | `invalid_arguments` |
| `get_cli_commands` | tidak ada | `count`, `commands[]` (`command`, `description`, `usage`, `layer`) | — |

### Kontrak hasil dan error

- **Field stabil** adalah nama dan tipe di `outputSchema` setiap tool serta nilai `category` error. **Field deskriptif** (`description`, `excerpt`, `explanation`, `template`, `content`, `score`) dapat berubah susunan katanya antar rilis; `score` hanya mengurutkan hasil dalam satu respons.
- Panggilan tool yang gagal mengembalikan `isError: true`, blok teks yang diawali kategori, dan `structuredContent.error` berisi `category`, `message`, `retryable`, serta `hint` opsional. Kategori: `invalid_arguments`, `not_found`, `unavailable`, `resource_limit`, `internal`.
- Hasil kosong bukan error: pencarian tanpa kecocokan mengembalikan `isError: false`, `count: 0`, dan `results: []`.
- Masalah protokol berupa error JSON-RPC, bukan hasil tool: tool tidak dikenal `-32602`, resource tidak dikenal `-32002`, metode tidak dikenal `-32601`, permintaan tidak valid `-32600`, JSON tidak valid `-32700`.

### Cara kerja pencarian

`search_docs` adalah **pencarian kata kunci leksikal**; tidak memakai embedding atau model semantik. Query dan halaman dipecah menjadi kata; stopword umum bahasa Inggris dan Indonesia diabaikan. Kecocokan judul paling berbobot, disusul tag, path, deskripsi, dan isi. Pengulangan di isi mengalami saturasi sehingga satu kata yang diulang berkali-kali tidak mendominasi, kata yang lebih jarang lebih berbobot, kata utuh mengalahkan prefiks (`migrat` tetap menemukan "migrations"), dan halaman yang cocok dengan lebih banyak kata query berperingkat lebih tinggi. `"Frasa berkutip"` harus muncul persis. Setiap hasil membawa kutipan terbatas (maksimal 200 karakter), deskripsi maksimal 300 karakter, dan maksimal 10 tag, sehingga respons tetap di bawah 512 + `limit` × 1.536 byte. Gunakan `get_doc` untuk membaca halaman lengkap.

---

## 3. Resource dan prompt

| URI resource | Isi |
|---|---|
| `krewire://docs/toc` | Daftar isi dokumentasi bahasa Inggris (metadata `list_docs`) |
| `krewire://ecosystem` | Manifes yang sama dengan hasil `get_ecosystem` |
| `krewire://components` | Katalog komponen lengkap beserta provenans (`list_components` tanpa filter) |
| `krewire://architecture-rules` | Aturan arsitektur (`get_architecture_rules`) |
| `krewire://rules` | Alias dari `krewire://architecture-rules` |

| Prompt | Fungsi |
|---|---|
| `krewire-architect` | Panduan membangun proyek dengan alur kerja zero-config dan paket Go modular Krewire |
| `kui-component-builder` | Panduan menulis komponen `.kiw` yang aksesibel dengan KrewireCSS dan KrewireTS |
| `krewire-migrator` | Panduan migrasi Go code-first dengan `orm/migrate` |

### Asal data

- **Komponen** dikompilasi dari paket `ui/components` di [`krewire/go`](https://github.com/krewire/go) (sebelumnya repositori `krewire/ui`). Revisi upstream yang dipin tercatat di `mcp/mcp/components.lock.json` pada repositori `krewire.com` dan diperiksa di CI; `list_components` melaporkannya di `catalog.ui_revision` dan `catalog.parity_verified`.
- **Data ekosistem** berasal dari manifes yang ditinjau, `mcp/mcp/ecosystem.json`, dan dibandingkan dengan inventaris organisasi GitHub. Repositori privat hanya diringkas (nama, layer, peran, status) tanpa daftar modul maupun deskripsi.

---

## 4. Contoh

Panggilan stateless dapat dilakukan dengan klien HTTP apa pun:

```bash
curl -s https://krewire.com/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_doc","arguments":{"path":"getting-started/mcp-server","locale":"id"}}}'
```

```bash
curl -s https://krewire.com/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_docs","arguments":{"query":"instalasi krew","locale":"id","limit":3}}}'
```

Sesi SSE: biarkan stream terbuka di satu terminal, lalu kirim POST ke `endpoint` yang dicetaknya dari terminal lain.

```bash
curl -N -H 'Accept: text/event-stream' https://krewire.com/mcp/sse
curl -s "https://krewire.com/mcp/message?sessionId=<id dari event endpoint>" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/list"}'
```

---

## 5. Batasan dan pemecahan masalah

| Gejala | Arti dan solusi |
|---|---|
| `413 Payload Too Large` | Body permintaan dibatasi 1 MiB. |
| `415 Unsupported Media Type` | Kirim `Content-Type: application/json` (misalnya `curl -H 'Content-Type: application/json'`). |
| `405 Method Not Allowed` | `/mcp/sse` hanya menerima GET, `/mcp/message` hanya menerima POST; header `Allow` mencantumkan metode yang valid. |
| `404` dengan error `-32011` | `sessionId` tidak dikenal atau kedaluwarsa (stream ditutup, 30 menit tanpa aktivitas, atau server dimulai ulang). Buka stream SSE baru. |
| `503` dengan error `-32012` dan `Retry-After` | Antrean respons sesi penuh karena klien tidak membaca stream SSE-nya. Baca stream lalu coba lagi. |
| `503` pada `/mcp/sse` | Server mencapai batas sesi bersamaan atau sedang dimatikan; coba lagi setelah jeda `Retry-After`. |
| Tool mengembalikan `unavailable` | Indeks dokumentasi belum dimuat; `/mcp/ready` menjawab `503` sampai siap. |
| `get_doc` mengembalikan `not_found` | Gunakan `path` atau `clean_path` persis seperti yang dikembalikan `list_docs` atau `search_docs`. |
