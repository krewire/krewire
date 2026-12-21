---
title: "Build an Online Store"
description: "From krew new --store to a deployed multi-store shop: products, checkout with a fake payment provider, sandbox payments, landing page, email, wildcard DNS and TLS."
date: "2026-12-12"
tags:
  - commerce
  - payments
  - multi-tenant
  - deployment
---

# Build an Online Store

In this guide you generate a store, sell a product with a fake payment provider, publish your own store and landing page, connect a payment sandbox, and prepare the deployment. Every step ends with a command or an output to check.

> **Not released yet.** This guide requires Krewire core and `krew` versions **after the commerce release**. With an earlier `krew`, the `--store` option does not exist. Progress: [krewire/krewire#833](https://github.com/krewire/krewire/issues/833) (commerce) and [krewire/krewire#853](https://github.com/krewire/krewire/issues/853) (store starter).

You need Go 1.27.3 or newer, git, [krew](/docs/getting-started/installation) and `curl`. You do not need a database, a mail server or a payment account.

---

## 1. Create and run the project

The name must be a lower-case slug: letters, digits and dashes, starting with a letter.

```bash
krew new my-shop --store --module example.com/my-shop
cd my-shop
go mod tidy
krew dev
```

`krew new` writes the files and creates a git repository. It does not download anything; `go mod tidy` does. Leave `krew dev` running and use a second terminal for the next commands.

**Check:**

```bash
curl -s http://localhost:8080/healthz
```

```json
{"payment_provider":"fake","status":"ok"}
```

Now open `http://demo.localhost:8080`. You see the landing page of a sample store. `http://kopi.localhost:8080` is a second one.

### How stores are addressed

| Address | What answers |
|---|---|
| `localhost:8080` | The main site. It also receives payment notifications |
| `demo.localhost:8080` | The store `demo` |
| `unknown.localhost:8080` | `404`. An unknown host never shows another store |

Browsers and current versions of `curl` resolve `*.localhost` to your own machine. With other tools, send the host yourself: `curl -H 'Host: demo.localhost' http://127.0.0.1:8080/`.

---

## 2. Create a product

Staff use an HTTP API under `/admin/` on the address of the store. In development, the main site hands out a token for a sample user:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/dev/token/owner | sed 's/.*"token":"\([^"]*\)".*/\1/')

curl -s -X PUT http://demo.localhost:8080/admin/products/sticker \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Sticker pack","kind":"digital","price":{"minor":5000,"currency":"IDR"},"delivery_url":"https://example.com/downloads/stickers"}'
```

`minor` is the amount in the smallest unit of the currency. For rupiah, `5000` is Rp5.000.

**Check:** open `http://demo.localhost:8080/products/sticker`. The page shows the product and an order form.

The token only says who the user is. The role comes from the membership record of the store, so the owner of `demo` gets `404` on the staff API of `kopi`.

---

## 3. Check out and pay

Fill in the form on the product page and press **Continue to payment**, then **Pay** on the fake payment page. To do the same from the terminal, first place an order:

```bash
ORDER=$(curl -s -X POST http://demo.localhost:8080/checkout \
  -H 'Content-Type: application/json' \
  -d '{"idempotency_key":"first-order","buyer":{"name":"Sari","email":"sari@example.com","phone":"081234567890"},"cart":{"lines":[{"product_id":"sticker","quantity":2}]}}' \
  | sed 's/.*"order_id":"\([^"]*\)".*/\1/')

curl -s -H 'Accept: application/json' http://demo.localhost:8080/orders/$ORDER
```

**Check:** the order has the status `pending_payment`.

```json
{"order_id":"ORD-…","status":"pending_payment","paid":false,"mode":"pending"}
```

The server calculates the total again from the catalog, so a changed price in the browser has no effect. Sending the same `idempotency_key` again returns the same order.

### How an order becomes paid

Only `POST /webhooks/payment` can mark an order paid. The store verifies the notification, asks the provider for the status, compares the amount and applies the change once. The staff API cannot skip this:

```bash
curl -s -X POST http://demo.localhost:8080/admin/orders/$ORDER/status \
  -H "Authorization: Bearer $TOKEN" -d '{"status":"paid"}'
```

**Check:** the answer is `409 Conflict`: `paid` is applied only by a confirmed settlement.

### Pay

Now press the **Pay** button of the fake provider from the terminal:

```bash
curl -s -o /dev/null -X POST http://localhost:8080/dev/pay/$ORDER
curl -s -H 'Accept: application/json' http://demo.localhost:8080/orders/$ORDER
```

**Check:** the order is paid.

```json
{"order_id":"ORD-…","status":"paid","paid":true,"mode":"page"}
```

### The receipt

Without a mail server, mail stays in memory. Read it on the main site:

```bash
curl -s http://localhost:8080/dev/mail
```

**Check:** the message has the subject `Payment received for order …` and contains the download link.

---

## 4. Open your own store with a landing page

`demo` and `kopi` are sample data and exist only in development. Add your own store in code. A landing page is data: a list of typed sections in a JSON file.

Create `internal/shop/seed/my-store.json`:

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

Create `internal/shop/open.go`:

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

The store ID is the subdomain. `Found` makes `user-1` the owner of the store and fails if the store already has staff. When you move to durable data (step 7), run this code once for each new store, not at every start.

Add this method to `internal/server/server.go`:

```go
// Open opens your own stores.
func (s *Server) Open(ctx context.Context) error { return shop.Open(ctx, s.shops, s.editor, s.staff) }
```

Call it in `main.go`, just before `net.Listen`:

```go
	if err := srv.Open(ctx); err != nil {
		return err
	}
```

**Check:** stop `krew dev` with Ctrl+C, start it again and open `http://my-store.localhost:8080`. The heading is "Start selling today".

`krew dev` restarts the store when a Go file changes, but not when a JSON file in `internal/` changes. Restart it yourself after editing the page. An invalid page stops the program at start-up and the message names the wrong field, for example `/sections/0/type: unknown_type`.

---

## 5. Configure the store

The store reads environment variables. `krew dev` takes them from your shell and from the file `.env`:

```bash
cp .env.example .env
krew dev
```

Without `krew dev`, load the file yourself: `set -a; . ./.env; set +a; go run .`. Restart the store after a change. `.gitignore` already excludes `.env`. Never commit real credentials. To use another port, change both `ADDR` and `PUBLIC_URL`; `krew dev --addr` has no effect on this starter.

### Email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` and `MAIL_FROM` with the values of your mail provider. The starter uses STARTTLS, normally on port 587. If your provider only offers implicit TLS (port 465), change `mail.SMTPEncryptionSTARTTLS` to `mail.SMTPEncryptionTLS` in `internal/server/server.go`.

**Check:** pay a test order with your own address. The receipt arrives, and `/dev/mail` now answers `404` because mail is no longer kept in memory.

---

## 6. Switch to a payment sandbox

The fake provider is for development only. To test a real one, choose a provider and use its **sandbox** credentials. Leave `PAYMENT_MODE=sandbox`; the store calls the production environment only when you set `PAYMENT_MODE=live`.

| `PAYMENT_PROVIDER` | Variables | Provider documentation |
|---|---|---|
| `doku` | `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, `DOKU_CHANNELS` | [DOKU Checkout](https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration), [payment channels](https://developers.doku.com/accept-payments/doku-checkout/configuration/supported-payment-methods) |
| `xendit` | `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN` | [API keys](https://docs.xendit.co/docs/api-keys), [webhooks](https://docs.xendit.co/docs/handling-webhooks) |
| `midtrans` | `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY` | [Account and keys](https://docs.midtrans.com/docs/midtrans-account), [notifications](https://docs.midtrans.com/docs/https-notification-webhooks) |

`DOKU_CHANNELS` is a comma-separated list of the channels that DOKU has activated for your account.

**Check:** after a restart, the health check names the new provider. This works even before you enter real sandbox keys for DOKU and Midtrans, because the store makes no payment call at start-up.

```bash
curl -s http://localhost:8080/healthz
```

### Receive notifications

The provider must be able to reach `https://<your main host>/webhooks/payment`. Register this one URL for all stores; the store finds the right order itself. There are two ways to test it:

1. **Staging server (recommended).** Deploy as in step 7 with sandbox credentials and `PAYMENT_MODE=sandbox`.
2. **Tunnel to your machine.** The tunnel must replace the host with `localhost:8080`. If it forwards its own host name, the store answers `404 store not found`. With Cloudflare Tunnel the option is `--http-host-header` (illustrative, not part of the starter):

```bash
cloudflared tunnel --url http://localhost:8080 --http-host-header localhost:8080
```

While the tunnel is open, the `/dev/` routes can be reached through it too, and they hand out staff tokens. Use sample data only and close the tunnel after the test.

Before you go live, enter the fees of your own contract in `internal/shop/shop.go`. The starter calculates with a fee of zero.

---

## 7. Deploy

### Before production

The starter keeps orders, products, pages and staff **in memory**, and they are lost on restart. This is fine for a staging test, not for real sales. First replace the fields of `MemoryBackends` in `internal/shop/shop.go` with durable implementations. The `README.md` of your project lists every interface and what it must guarantee. Replace `Orders` and `Processed` together.

### Build

```bash
gofmt -l . && go vet ./... && go test ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -o bin/ .
```

**Check:** `bin/` contains one file, `my-shop`. Build releases from a fresh `git clone`, so that a file ignored by git cannot be missing unnoticed.

### Environment

Create a file such as `/etc/my-shop.env` that only the service can read. The values in angle brackets are placeholders:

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

`openssl rand -hex 32` creates a suitable secret. With `APP_ENV=production` the program refuses to start with the fake provider, a public URL without HTTPS or a short secret. The `/dev/` routes and the sample stores do not exist, and your staff tokens must come from your own login service, signed with the same secret (the claims are in the `README.md` of your project). The service user needs write access to `UPLOAD_DIR`.

Run the binary as a service as described in [Deployment & Operations](/docs/guides/deployment-and-operations), with `EnvironmentFile=/etc/my-shop.env` instead of the `Environment=` lines.

### Wildcard DNS and TLS

Every store is a subdomain, so you need both of these:

1. **DNS:** one record for `shop.example` and one wildcard record for `*.shop.example`, pointing at your server.
2. **TLS:** a certificate that covers `shop.example` **and** `*.shop.example`.

A wildcard certificate cannot be issued with the HTTP-01 challenge, so the `certbot --nginx` command from the deployment guide is not enough. Use the [DNS-01 challenge](https://letsencrypt.org/docs/challenge-types/), or an [origin certificate](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/) if your domain is behind a proxy such as Cloudflare. Certificates issued by Krewire itself are planned in [krewire/krewire#284](https://github.com/krewire/krewire/issues/284).

The reverse proxy must pass the original host to the store:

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

Leave `TRUSTED_PROXIES` empty with this configuration. Set it, as CIDR prefixes, only if your proxy changes `Host` and sends the original name in `X-Forwarded-Host`. The store ignores that header from every other address.

**Check:**

```bash
curl -s https://shop.example/healthz
curl -s -o /dev/null -w '%{http_code}\n' https://my-store.shop.example/
curl -s -o /dev/null -w '%{http_code}\n' https://unknown.shop.example/
```

The answers are the health check, `200` and `404`. Then pay one sandbox order from start to finish before you set `PAYMENT_MODE=live` with production credentials.

---

## 8. Troubleshooting

| Symptom | Cause and solution |
|---|---|
| The program stops with `doku config: ClientID is empty` or `xendit config: …` | A credential is missing, or a Xendit key belongs to the other mode. Xendit test keys start with `xnd_development`. |
| Midtrans starts, but every checkout fails | The store does not check the Midtrans keys at start-up. Make sure that both are set and belong to the sandbox or production environment you selected. |
| Checkout answers `500` and the log says `checkout: create payment …` | The provider refused the request or could not be reached. The log line has the reason. Check that the keys match `PAYMENT_MODE`. |
| One payment method fails, others work | The provider has not activated the channel for your account. Ask the provider, and list only active channels in `DOKU_CHANNELS`. |
| The buyer paid, but the order stays `pending_payment` | The notification did not arrive or was rejected. Look at the delivery log of the provider and find the answer in the next three rows. |
| Webhook answer `404 store not found` | The host is not your main host. Register the URL on the host of `PUBLIC_URL`, or let the tunnel replace the host. |
| Webhook answer `401` with `signature_invalid` | The secret key or callback token is wrong, or a proxy changed the body or the path. |
| Webhook answer `503` with `retry-later` | The provider has not confirmed the payment yet. It sends the notification again later. |
| A store answers `404` on its subdomain | The store was not opened (step 4), or the proxy does not pass `Host`. |
| A store does not resolve, or the browser shows a certificate warning | The wildcard DNS record is missing, or the certificate covers only `shop.example`. |
| The order is paid, but no receipt arrives | The log says `receipt not sent` with the reason. A mail failure never cancels a payment. Check host, port, user and `MAIL_FROM`. |
| `PUBLIC_URL must be a localhost URL unless APP_ENV=production` | Outside production, the store only runs on your own machine, because the development helpers are active. |

---

## 9. What is included and what is planned

| Part | State | Issue |
|---|---|---|
| Store starter and `krew new --store` | Implemented, not released yet | [#853](https://github.com/krewire/krewire/issues/853) |
| Payment contract with confirmed settlement; DOKU and Xendit adapters | Implemented, not released yet | [#834](https://github.com/krewire/krewire/issues/834), [#835](https://github.com/krewire/krewire/issues/835), [#837](https://github.com/krewire/krewire/issues/837) |
| Stores by host name, landing page sections | Implemented, not released yet | [#842](https://github.com/krewire/krewire/issues/842), [#843](https://github.com/krewire/krewire/issues/843) |
| Shipping rates | Library only; the starter arranges shipping with the buyer after the order | [#852](https://github.com/krewire/krewire/issues/852) |
| Email campaigns | Library only; the starter sends receipts | [#846](https://github.com/krewire/krewire/issues/846) |
| Durable database stores | Not included; you implement the interfaces | [#853](https://github.com/krewire/krewire/issues/853) |
| Admin pages in the browser | Not included; the starter has an HTTP API for staff | [#853](https://github.com/krewire/krewire/issues/853) |
| Automatic wildcard certificates | Planned | [#284](https://github.com/krewire/krewire/issues/284) |
