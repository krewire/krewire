---
title: Jembatan Poliglot & Proyek Eksisting
description: Adopsi Krewire secara bertahap pada proyek Go, TypeScript, Python, PHP, dan Rust dengan kontrak bersama dan CLI terpadu.
---

# Jembatan Poliglot & Proyek Eksisting

Krewire menghubungkan proyek eksisting lintas **Go, TypeScript/Node, Python, PHP, dan Rust** di bawah satu CLI (`krew`), konvensi runtime bersama (`KRW_*`), dan kontrak antar-layanan yang konsisten.

## 1. Mengadopsi Proyek Eksisting

Jalankan `krew init --adopt` di dalam repositori yang sudah ada. `krew` mendeteksi manifest bahasa secara otomatis (`go.mod`, `package.json`, `pyproject.toml`, `requirements.txt`, `composer.json`, atau `Cargo.toml`) dan menampilkan paket jembatan Krewire yang sesuai tanpa perlu menulis ulang kode lama:

```bash
krew init --adopt --no-input
```

| Ekosistem | Manifest | Jembatan Krewire | Adapter HTTP / AI |
|---|---|---|---|
| Go | `go.mod` | `pkg.krewire.com/go/app` | `pkg.krewire.com/go/web`, `pkg.krewire.com/go/ai` |
| TypeScript / Node | `package.json` | `@krewire/core` + `@krewire/ui` | `@krewire/app` (`adaptRequest`) |
| Python | `pyproject.toml`, `requirements.txt` | `krewire.core` (`py/core/`) | `krewire.web` (`RequestAdapter`, `WSGIBridgeMiddleware`), `krewire.ai` (`AgentBridge`) |
| PHP | `composer.json` | `Krewire\Core\Bridge` (`php/core/bridge/`) | `Krewire\Web\Adapter` (`php/web/`) |
| Rust | `Cargo.toml` | `krewire-bridge` (`rs/core/bridge/`) | `krewire-web` (`rs/web/`) |

## 2. Kontrak Bersama Lintas Bahasa

Setiap jembatan bahasa mengimplementasikan tiga primitif yang sama agar layanan berbeda bahasa dapat berkomunikasi dengan mulus:

1. **Lingkungan Runtime (`KRW_*`)**: `KRW_ENV` (default `local`), `KRW_DEBUG` (`1`/`true`/`yes`), `KRW_AUTH_URL`, dan `KRW_REQUEST_ID`.
2. **Ekstraksi Token Bearer**: Parsing `Authorization: Bearer <token>` secara *case-insensitive* untuk token Krewire Auth / OIDC.
3. **Amplop Error Standar**:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "missing token",
    "request_id": "req-123"
  }
}
```
