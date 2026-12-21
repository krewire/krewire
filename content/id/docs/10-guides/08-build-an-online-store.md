---
title: "Membangun Toko Online"
description: "Dari krew new --store sampai toko multi-tenant siap deploy: produk, checkout dengan penyedia pembayaran tiruan, sandbox pembayaran, landing page, email, serta wildcard DNS dan TLS."
date: "2026-12-12"
tags:
  - commerce
  - payments
  - multi-tenant
  - deployment
---

# Membangun Toko Online

Dalam panduan ini Anda membuat toko, menjual produk dengan penyedia pembayaran tiruan, menerbitkan toko dan landing page sendiri, menghubungkan sandbox pembayaran, lalu menyiapkan deployment. Setiap langkah diakhiri dengan perintah atau keluaran yang bisa Anda periksa.

> **Belum dirilis.** Panduan ini membutuhkan Krewire core dan `krew` versi **setelah rilis commerce**. Pada `krew` versi sebelumnya, opsi `--store` belum ada. Perkembangannya: [krewire/krewire#833](https://github.com/krewire/krewire/issues/833) (commerce) dan [krewire/krewire#853](https://github.com/krewire/krewire/issues/853) (starter toko).

Anda memerlukan Go 1.27.3 atau lebih baru, git, [krew](/id/docs/getting-started/installation), dan `curl`. Anda tidak memerlukan database, server email, atau akun pembayaran.

---

## 1. Membuat dan menjalankan proyek

Nama proyek harus berupa slug huruf kecil: huruf, angka, dan tanda hubung, diawali huruf.

```bash
krew new my-shop --store --module example.com/my-shop
cd my-shop
go mod tidy
krew dev
```

`krew new` menulis berkas dan membuat repositori git. Perintah ini tidak mengunduh apa pun; `go mod tidy` yang mengunduh dependensi. Biarkan `krew dev` tetap berjalan dan gunakan terminal kedua untuk perintah berikutnya.

**Periksa:**

```bash
curl -s http://localhost:8080/healthz
```

```json
{"payment_provider":"fake","status":"ok"}
```

Sekarang buka `http://demo.localhost:8080`. Anda akan melihat landing page toko contoh. Toko contoh kedua ada di `http://kopi.localhost:8080`.

### Alamat setiap toko

| Alamat | Yang menjawab |
|---|---|
| `localhost:8080` | Situs utama. Notifikasi pembayaran juga diterima di sini |
| `demo.localhost:8080` | Toko `demo` |
| `unknown.localhost:8080` | `404`. Host yang tidak dikenal tidak pernah menampilkan toko lain |

Browser dan `curl` versi terkini mengarahkan `*.localhost` ke komputer Anda sendiri. Dengan alat lain, kirim host secara manual: `curl -H 'Host: demo.localhost' http://127.0.0.1:8080/`.

---

## 2. Membuat produk

Staf memakai API HTTP di bawah `/admin/` pada alamat toko. Saat pengembangan, situs utama memberikan token untuk pengguna contoh:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/dev/token/owner | sed 's/.*"token":"\([^"]*\)".*/\1/')

curl -s -X PUT http://demo.localhost:8080/admin/products/sticker \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Sticker pack","kind":"digital","price":{"minor":5000,"currency":"IDR"},"delivery_url":"https://example.com/downloads/stickers"}'
```

`minor` adalah jumlah dalam satuan terkecil mata uang. Untuk rupiah, `5000` berarti Rp5.000.

**Periksa:** buka `http://demo.localhost:8080/products/sticker`. Halaman itu menampilkan produk dan formulir pemesanan.

Token hanya menyatakan siapa penggunanya. Perannya diambil dari catatan keanggotaan toko, sehingga pemilik `demo` mendapat `404` pada API staf milik `kopi`.

---

## 3. Checkout dan bayar

Isi formulir di halaman produk dan tekan **Continue to payment**, lalu **Pay** di halaman pembayaran tiruan. Untuk melakukan hal yang sama dari terminal, buat pesanan lebih dulu:

```bash
ORDER=$(curl -s -X POST http://demo.localhost:8080/checkout \
  -H 'Content-Type: application/json' \
  -d '{"idempotency_key":"first-order","buyer":{"name":"Sari","email":"sari@example.com","phone":"081234567890"},"cart":{"lines":[{"product_id":"sticker","quantity":2}]}}' \
  | sed 's/.*"order_id":"\([^"]*\)".*/\1/')

curl -s -H 'Accept: application/json' http://demo.localhost:8080/orders/$ORDER
```

**Periksa:** status pesanan adalah `pending_payment`.

```json
{"order_id":"ORD-…","status":"pending_payment","paid":false,"mode":"pending"}
```

Server menghitung ulang total dari katalog, jadi harga yang diubah di browser tidak berpengaruh. Mengirim `idempotency_key` yang sama akan mengembalikan pesanan yang sama.

### Bagaimana pesanan menjadi lunas

Hanya `POST /webhooks/payment` yang dapat menandai pesanan lunas. Toko memverifikasi notifikasi, menanyakan status ke penyedia pembayaran, mencocokkan jumlahnya, lalu menerapkan perubahan satu kali. API staf tidak bisa melewati proses ini:

```bash
curl -s -X POST http://demo.localhost:8080/admin/orders/$ORDER/status \
  -H "Authorization: Bearer $TOKEN" -d '{"status":"paid"}'
```

**Periksa:** jawabannya `409 Conflict`: status `paid` hanya diterapkan oleh penyelesaian pembayaran yang terkonfirmasi.

### Membayar

Sekarang tekan tombol **Pay** milik penyedia tiruan dari terminal:

```bash
curl -s -o /dev/null -X POST http://localhost:8080/dev/pay/$ORDER
curl -s -H 'Accept: application/json' http://demo.localhost:8080/orders/$ORDER
```

**Periksa:** pesanan sudah lunas.

```json
{"order_id":"ORD-…","status":"paid","paid":true,"mode":"page"}
```

### Bukti pembayaran

Tanpa server email, email disimpan di memori. Baca melalui situs utama:

```bash
curl -s http://localhost:8080/dev/mail
```

**Periksa:** email memiliki subjek `Payment received for order …` dan berisi tautan unduhan.

---

## 4. Membuka toko sendiri dengan landing page

`demo` dan `kopi` adalah data contoh dan hanya ada saat pengembangan. Tambahkan toko Anda sendiri melalui kode. Landing page berbentuk data: daftar section bertipe di dalam berkas JSON.

Buat `internal/shop/seed/my-store.json`:

```json
{
  "schemaVersion": 2,
  "slug": "index",
  "title": "My Store",
  "description": "Templates for small businesses.",
  "lang": "en",
  "sections": [
    {"id": "hero", "type": "text", "props": {"level": "1", "heading": "Start selling today", "text": "<p>One kit with everything you need.</p>"}},
    {"id": "cta", "type": "buttons", "props": {"items": [
      {"label": "Buy the starter kit", "link": {"kind": "product", "target": "starter-kit"}, "variant": "primary"}
    ]}}
  ]
}
```

Buat `internal/shop/open.go`:

```go
package shop

import (
	"context"

	"github.com/krewire/krewire/auth/authz"
	"github.com/krewire/krewire/commerce"
	"github.com/krewire/krewire/commerce/storeaccess"
	"github.com/krewire/krewire/web/landing"
)

// Open opens your own stores. Unlike Seed, it also runs in production.
func Open(ctx context.Context, shops *Shops, editor *landing.Editor, staff *storeaccess.Service) error {
	store := storeaccess.Store{ID: "my-store", TenantID: "ten_my_store"}
	sh := shops.Add(store, "My Store")
	if err := sh.Catalog.PutProduct(ctx, commerce.Product{ID: "starter-kit", Name: "Starter kit", Kind: commerce.ProductDigital,
		Price: commerce.IDR(50_000), DeliveryURL: "https://example.com/downloads/starter-kit"}); err != nil {
		return err
	}
	owner := authz.Principal{Subject: "user-1", Kind: authz.KindUser, TenantID: store.TenantID}
	if _, err := staff.Found(ctx, owner, store); err != nil {
		return err
	}
	return seedPage(ctx, editor, store.ID) // publishes seed/my-store.json
}
```

ID toko menjadi subdomain. `Found` menjadikan `user-1` pemilik toko dan gagal jika toko itu sudah memiliki staf. Setelah Anda beralih ke data permanen (langkah 7), jalankan kode ini sekali untuk setiap toko baru, bukan setiap kali program dimulai.

Tambahkan method ini ke `internal/server/server.go`:

```go
// Open opens your own stores.
func (s *Server) Open(ctx context.Context) error { return shop.Open(ctx, s.shops, s.editor, s.staff) }
```

Panggil method itu di `main.go`, tepat sebelum `net.Listen`:

```go
	if err := srv.Open(ctx); err != nil {
		return err
	}
```

**Periksa:** hentikan `krew dev` dengan Ctrl+C, jalankan lagi, lalu buka `http://my-store.localhost:8080`. Judulnya "Start selling today".

`krew dev` memulai ulang toko saat berkas Go berubah, tetapi tidak saat berkas JSON di `internal/` berubah. Mulai ulang sendiri setelah mengedit halaman. Halaman yang tidak valid menghentikan program saat dimulai, dan pesannya menyebut bagian yang salah, misalnya `/sections/0/type: unknown_type`.

---

## 5. Mengatur konfigurasi toko

Toko membaca environment variable. `krew dev` mengambilnya dari shell Anda dan dari berkas `.env`:

```bash
cp .env.example .env
krew dev
```

Tanpa `krew dev`, muat sendiri berkas itu: `set -a; . ./.env; set +a; go run .`. Mulai ulang toko setelah ada perubahan. `.gitignore` sudah mengecualikan `.env`. Jangan pernah melakukan commit kredensial asli. Untuk memakai port lain, ubah `ADDR` dan `PUBLIC_URL` sekaligus; `krew dev --addr` tidak berpengaruh pada starter ini.

### Email

Isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, dan `MAIL_FROM` dengan data dari penyedia email Anda. Starter ini memakai STARTTLS, biasanya di port 587. Jika penyedia Anda hanya menyediakan TLS implisit (port 465), ubah `mail.SMTPEncryptionSTARTTLS` menjadi `mail.SMTPEncryptionTLS` di `internal/server/server.go`.

**Periksa:** bayar pesanan uji dengan alamat email Anda sendiri. Bukti pembayaran masuk, dan `/dev/mail` kini menjawab `404` karena email tidak lagi disimpan di memori.

---

## 6. Beralih ke sandbox pembayaran

Penyedia tiruan hanya untuk pengembangan. Untuk menguji penyedia sungguhan, pilih salah satu dan gunakan kredensial **sandbox** miliknya. Biarkan `PAYMENT_MODE=sandbox`; toko baru memanggil lingkungan produksi jika Anda mengisi `PAYMENT_MODE=live`.

| `PAYMENT_PROVIDER` | Variabel | Dokumentasi penyedia |
|---|---|---|
| `doku` | `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, `DOKU_CHANNELS` | [DOKU Checkout](https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration), [kanal pembayaran](https://developers.doku.com/accept-payments/doku-checkout/configuration/supported-payment-methods) |
| `xendit` | `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN` | [API key](https://docs.xendit.co/docs/api-keys), [webhook](https://docs.xendit.co/docs/handling-webhooks) |
| `midtrans` | `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY` | [Akun dan key](https://docs.midtrans.com/docs/midtrans-account), [notifikasi](https://docs.midtrans.com/docs/https-notification-webhooks) |

`DOKU_CHANNELS` adalah daftar kanal, dipisahkan koma, yang sudah diaktifkan DOKU untuk akun Anda, misalnya QRIS, virtual account (VA), atau e-wallet.

**Periksa:** setelah dimulai ulang, health check menyebut penyedia yang baru. Untuk DOKU dan Midtrans, ini sudah berhasil sebelum Anda mengisi key sandbox asli, karena toko tidak memanggil API pembayaran saat dimulai.

```bash
curl -s http://localhost:8080/healthz
```

### Menerima notifikasi

Penyedia harus bisa menjangkau `https://<host utama Anda>/webhooks/payment`. Daftarkan satu URL ini untuk semua toko; toko menemukan pesanan yang tepat dengan sendirinya. Ada dua cara mengujinya:

1. **Server staging (disarankan).** Lakukan deployment seperti langkah 7 dengan kredensial sandbox dan `PAYMENT_MODE=sandbox`.
2. **Tunnel ke komputer Anda.** Tunnel harus mengganti host menjadi `localhost:8080`. Jika tunnel meneruskan nama host miliknya sendiri, toko menjawab `404 store not found`. Di Cloudflare Tunnel, opsinya `--http-host-header` (ilustrasi, bukan bagian dari starter):

```bash
cloudflared tunnel --url http://localhost:8080 --http-host-header localhost:8080
```

Selama tunnel terbuka, rute `/dev/` juga bisa dijangkau melaluinya, dan rute itu memberikan token staf. Gunakan hanya data contoh dan tutup tunnel setelah pengujian.

Sebelum go-live, isi biaya sesuai kontrak Anda di `internal/shop/shop.go`. Starter ini menghitung dengan biaya nol.

---

## 7. Deployment

### Sebelum produksi

Starter menyimpan pesanan, produk, halaman, dan staf **di memori**, dan semuanya hilang saat program dimulai ulang. Ini cukup untuk uji staging, tetapi tidak untuk penjualan sungguhan. Ganti dulu field `MemoryBackends` di `internal/shop/shop.go` dengan implementasi permanen. `README.md` di proyek Anda memuat setiap interface beserta hal yang wajib dijaminnya. Ganti `Orders` dan `Processed` secara bersamaan.

### Build

```bash
gofmt -l . && go vet ./... && go test ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -o bin/ .
```

**Periksa:** `bin/` berisi satu berkas, `my-shop`. Buat rilis dari `git clone` yang baru, supaya berkas yang diabaikan git tidak hilang tanpa ketahuan.

### Environment

Buat berkas seperti `/etc/my-shop.env` yang hanya bisa dibaca oleh service. Nilai di dalam kurung sudut adalah placeholder:

```bash
APP_ENV=production
ADDR=127.0.0.1:8080
PUBLIC_URL=https://shop.example
AUTH_JWT_SECRET=<at least 32 random bytes>
PAYMENT_PROVIDER=doku
PAYMENT_MODE=sandbox
DOKU_CLIENT_ID=<client id>
DOKU_SECRET_KEY=<secret key>
DOKU_CHANNELS=QRIS
SMTP_HOST=<mail host>
SMTP_USERNAME=<mail user>
SMTP_PASSWORD=<mail password>
MAIL_FROM=orders@shop.example
UPLOAD_DIR=/var/lib/my-shop/uploads
```

`openssl rand -hex 32` menghasilkan secret yang memenuhi syarat. Dengan `APP_ENV=production`, program menolak berjalan jika memakai penyedia tiruan, URL publik tanpa HTTPS, atau secret yang terlalu pendek. Rute `/dev/` dan toko contoh tidak ada, dan token staf harus berasal dari layanan login Anda sendiri, ditandatangani dengan secret yang sama (klaimnya ada di `README.md` proyek Anda). Pengguna service memerlukan izin tulis ke `UPLOAD_DIR`.

Jalankan binary sebagai service seperti dijelaskan di [Deployment & Operasional](/id/docs/guides/deployment-and-operations), dengan `EnvironmentFile=/etc/my-shop.env` sebagai pengganti baris `Environment=`.

### Wildcard DNS dan TLS

Setiap toko adalah subdomain, jadi Anda memerlukan keduanya:

1. **DNS:** satu record untuk `shop.example` dan satu record wildcard untuk `*.shop.example`, mengarah ke server Anda.
2. **TLS:** sertifikat yang mencakup `shop.example` **dan** `*.shop.example`.

Sertifikat wildcard tidak bisa diterbitkan dengan challenge HTTP-01, jadi perintah `certbot --nginx` dari panduan deployment tidak cukup. Gunakan [challenge DNS-01](https://letsencrypt.org/docs/challenge-types/), atau [sertifikat origin](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/) jika domain Anda berada di balik proxy seperti Cloudflare. Penerbitan sertifikat oleh Krewire sendiri direncanakan di [krewire/krewire#284](https://github.com/krewire/krewire/issues/284).

Reverse proxy harus meneruskan host asli ke toko:

```nginx
server {
    listen 443 ssl;
    server_name shop.example *.shop.example;

    ssl_certificate     /etc/ssl/shop.example/fullchain.pem;
    ssl_certificate_key /etc/ssl/shop.example/privkey.pem;

    client_max_body_size 8m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Dengan konfigurasi ini, biarkan `TRUSTED_PROXIES` kosong. Isi dengan prefiks CIDR hanya jika proxy Anda mengubah `Host` dan mengirim nama aslinya di `X-Forwarded-Host`. Toko mengabaikan header itu dari alamat lain.

**Periksa:**

```bash
curl -s https://shop.example/healthz
curl -s -o /dev/null -w '%{http_code}\n' https://my-store.shop.example/
curl -s -o /dev/null -w '%{http_code}\n' https://unknown.shop.example/
```

Jawabannya adalah health check, `200`, dan `404`. Setelah itu, bayar satu pesanan sandbox dari awal sampai akhir sebelum Anda mengisi `PAYMENT_MODE=live` dengan kredensial produksi.

---

## 8. Pemecahan masalah

| Gejala | Penyebab dan solusi |
|---|---|
| Program berhenti dengan `doku config: ClientID is empty` atau `xendit config: …` | Ada kredensial yang kosong, atau key Xendit milik mode yang lain. Key uji Xendit diawali `xnd_development`. |
| Midtrans berjalan, tetapi setiap checkout gagal | Toko tidak memeriksa key Midtrans saat dimulai. Pastikan keduanya terisi dan milik lingkungan sandbox atau produksi yang Anda pilih. |
| Checkout menjawab `500` dan log berisi `checkout: create payment …` | Penyedia menolak permintaan atau tidak bisa dijangkau. Alasannya ada di baris log itu. Periksa apakah key sesuai dengan `PAYMENT_MODE`. |
| Satu metode pembayaran gagal, yang lain berhasil | Penyedia belum mengaktifkan kanal itu untuk akun Anda. Hubungi penyedia, dan cantumkan hanya kanal yang aktif di `DOKU_CHANNELS`. |
| Pembeli sudah membayar, tetapi pesanan tetap `pending_payment` | Notifikasi tidak sampai atau ditolak. Lihat log pengiriman milik penyedia dan cari jawabannya di tiga baris berikut. |
| Webhook menjawab `404 store not found` | Host-nya bukan host utama Anda. Daftarkan URL pada host di `PUBLIC_URL`, atau atur tunnel agar mengganti host. |
| Webhook menjawab `401` dengan `signature_invalid` | Secret key atau callback token salah, atau proxy mengubah isi atau path permintaan. |
| Webhook menjawab `503` dengan `retry-later` | Penyedia belum mengonfirmasi pembayaran. Penyedia akan mengirim notifikasi lagi nanti. |
| Toko menjawab `404` di subdomainnya | Toko belum dibuka (langkah 4), atau proxy tidak meneruskan `Host`. |
| Alamat toko tidak ditemukan, atau browser menampilkan peringatan sertifikat | Record wildcard DNS belum ada, atau sertifikat hanya mencakup `shop.example`. |
| Pesanan lunas, tetapi bukti pembayaran tidak masuk | Log berisi `receipt not sent` beserta alasannya. Kegagalan email tidak pernah membatalkan pembayaran. Periksa host, port, pengguna, dan `MAIL_FROM`. |
| `PUBLIC_URL must be a localhost URL unless APP_ENV=production` | Di luar produksi, toko hanya berjalan di komputer Anda sendiri, karena alat bantu pengembangan aktif. |

---

## 9. Yang sudah ada dan yang direncanakan

| Bagian | Status | Issue |
|---|---|---|
| Starter toko dan `krew new --store` | Sudah dibuat, belum dirilis | [#853](https://github.com/krewire/krewire/issues/853) |
| Kontrak pembayaran dengan penyelesaian terkonfirmasi; adapter DOKU dan Xendit | Sudah dibuat, belum dirilis | [#834](https://github.com/krewire/krewire/issues/834), [#835](https://github.com/krewire/krewire/issues/835), [#837](https://github.com/krewire/krewire/issues/837) |
| Toko berdasarkan nama host, section landing page | Sudah dibuat, belum dirilis | [#842](https://github.com/krewire/krewire/issues/842), [#843](https://github.com/krewire/krewire/issues/843) |
| Tarif pengiriman | Hanya pustaka; starter mengatur pengiriman dengan pembeli setelah pesanan dibuat | [#852](https://github.com/krewire/krewire/issues/852) |
| Kampanye email | Hanya pustaka; starter mengirim bukti pembayaran | [#846](https://github.com/krewire/krewire/issues/846) |
| Penyimpanan database permanen | Tidak termasuk; Anda mengimplementasikan interface-nya | [#853](https://github.com/krewire/krewire/issues/853) |
| Halaman admin di browser | Tidak termasuk; starter menyediakan API HTTP untuk staf | [#853](https://github.com/krewire/krewire/issues/853) |
| Sertifikat wildcard otomatis | Direncanakan | [#284](https://github.com/krewire/krewire/issues/284) |
