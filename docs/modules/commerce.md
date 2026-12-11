# `commerce`

Import: `github.com/krewire/krewire/commerce`

## Purpose

Payment gateway integration, payment tokenization, and webhook notification verification for Krewire monetization (Model C). Provides provider abstractions with adapters for Midtrans (Snap API, Core API, and SHA-512 signature verification for QRIS, Virtual Accounts, E-Wallets, and Credit Cards) and DOKU Checkout (hosted checkout, status API, Checkout and SNAP notifications, SNAP access tokens).

## Main API

- `Provider` interface (every adapter):
  - `Name() string`
  - `CreatePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error)`
  - `GetStatus(ctx context.Context, orderID string) (*PaymentResponse, error)`
  - `VerifyWebhook(payload []byte) (*WebhookEvent, error)`
  - `CancelPayment(ctx context.Context, orderID string) error`
- `Refunder` optional capability: `Refund(ctx, RefundRequest) (*RefundResponse, error)`. Detect it with a type assertion; providers without refunds still satisfy `Provider`.
- Money: `Amount{Minor int64, Currency Currency}`, `NewAmount`, `IDR`, `ParseAmount(s, currency, RoundingMode)`, `Amount.Decimal()`.
- Settlement: `Settler{Store, AcceptSignedNotificationAsEvidence}.Settle(ctx, provider, Notification) (SettlementDecision, error)`.
- Idempotency: `NewIdempotencyKey(provider, transactionID, status)`, `ProcessedStore` (`Seen`/`Claim`/`Release`), `MemoryProcessedStore`.
- Refund guard: `RefundPolicy{Threshold, Approve}.Refund(ctx, provider, RefundRequest)`.
- Fees: `FeeSchedule`, `LoadFeeSchedules(io.Reader) (FeeTable, error)`, `BearerSelection{Product, Checkout, StoreDefault}`, `Quote(subtotal, channel, BearerSelection, FeeSchedule) (Breakdown, error)`, typed `*FeeError` (`Code`).
- Invoice IDs: `NewInvoiceIDMapper(InvoiceIDConfig, InvoiceIDStore)`, `Issue`, `Resolve`, `Valid`, `MemoryInvoiceIDStore`.
- Midtrans: `NewMidtransProvider(MidtransConfig)`, `CalculateMidtransSignature(orderID, statusCode, grossAmount, serverKey)`.
- DOKU: `NewDOKUProvider(DOKUConfig)`, `ReadDOKUNotification`, `DOKUProvider.SNAPAccessToken`, `SNAPRequest`, `Readiness`, `DOKUInvoiceIDConfig`, `DOKUCheckoutSignature`, `DOKUSNAPSymmetricSignature`, `DOKUSNAPTokenSignature`, `DOKUSNAPAck`, errors `ErrChannelNotEnabled`, `ErrDOKUAuth`, `*DOKUError`.
- Catalog: `Product` (`ProductPhysical`/`ProductDigital`), `Variant`, `OrderBump`, `Coupon`, `CheckoutField`, `CheckoutDesign`, `SuccessBehavior`, each with `Validate`; `RequiredBuyerFields(kinds...)`, `ValidateCheckoutFields`, `ValidateRedirectURL(url, allowedSchemes)`, `RenderTemplate`, `UnknownTemplateVariables`, `HeadlineVariables`, `CatalogSchema()`.
- Pricing: `PriceCart(Cart, Catalog, []CouponState, now) (PricedCart, error)`, `PricedCart.Err`, `PricedCart.Explain`, `NormalizeCouponCode`.
- Catalog storage: `CatalogStore` (`Products`, `Coupons`, `PutProduct`, `PutCoupon`, `RedeemCoupon`, `ReleaseCoupon`), `MemoryCatalogStore`.
- Validation errors: `ErrValidation`, `*ValidationError{Fields []FieldError{Field, Code, Message}}`.
- Test kit `commerce/commercetest`: `Provider` (in-memory fake with signed notifications, status faults and refunds) and `Server` (httptest fake API).
- Domain types: `PaymentRequest`, `PaymentResponse`, `CustomerDetail`, `ItemDetail`, `WebhookEvent`, `PaymentMethod`, `PaymentStatus` (`StatusPending`, `StatusSettled`, `StatusExpired`, `StatusFailed`, `StatusCancelled`).

## Money

New APIs use `Amount`: an integer number of minor units plus an ISO 4217 code. IDR is treated as having no minor unit (integer rupiah); USD, EUR, SGD, MYR and similar use 2 decimals; BHD and KWD use 3. Unsupported currencies are rejected.

Every conversion names its `RoundingMode`; the zero value is invalid:

| Mode | `"12.345" USD` | `"1500.5" IDR` |
|---|---|---|
| `RoundExact` | error | error |
| `RoundHalfUp` (ties away from zero) | 12.35 | 1501 |
| `RoundHalfEven` | 12.34 | 1500 |
| `RoundDown` (toward zero) | 12.34 | 1500 |
| `RoundUp` (away from zero) | 12.35 | 1501 |

Modes marshal to and from the names `exact`, `half-up`, `half-even`, `down` and `up` for configuration files.

`PaymentRequest.GrossAmount`, `ItemDetail.Price` and `WebhookEvent.GrossAmount` are deprecated `float64` fields that keep working. `legacy.go` is the only float bridge: `AmountFromFloat` (formats the float as its shortest decimal, then rounds with the given mode), `Amount.Float64`, `PaymentRequest.ResolveAmount` and `ItemDetail.ResolveUnitPrice`. When both the new `Amount`/`UnitPrice` and the deprecated float are set they must agree.

## Settlement

A notification is a trigger, not proof. `Settler.Settle` verifies the payload with the provider, queries `GetStatus`, compares the confirmed amount and currency with the order and returns one decision:

| Action | Meaning |
|---|---|
| `settle` | Provider confirmed payment of the expected amount. Mark the order paid. Returned at most once per idempotency key. |
| `apply-status` | Provider confirmed a forward non-paid change (pending to expired, failed or cancelled). Record `Status`, do not mark paid. |
| `ignore-duplicate` | Already processed, already settled or unchanged. |
| `ignore-regression` | Would move the order backwards (settled to pending or expired, expired to pending). |
| `retry-later` | Status could not be confirmed (status API failed, provider not yet settled, or store unavailable). Run `Settle` again later. |
| `reject-mismatch` | Bad signature, different order ID, amount or currency. |

Rules:

- `settle` is returned only when the status query reports settled. A "settled" notification with a pending status query yields `retry-later` (`status_not_confirmed`).
- Ordering: pending < expired/failed/cancelled < settled. A payment confirmed after expiry still settles, so paid orders never stay unpaid.
- Idempotency: the key is `provider:transaction:status` (parts query-escaped). `ProcessedStore.Claim` must be atomic (for SQL, `INSERT ... ON CONFLICT DO NOTHING`); if persisting the decision fails, call `Release` so a replay can settle again. Durable stores belong in `krewire/hub`.
- When `GetStatus` fails the decision is `retry-later`. With `AcceptSignedNotificationAsEvidence: true`, a notification whose signature the provider actually verified (`WebhookEvent.SignatureVerified`) is used instead; the decision is marked `status_source: signed_notification` and `recheck_required: true`. Unsigned notifications never qualify.
- A non-nil error means invalid arguments (no store, no invoice ID, unsupported currency). Every business outcome is a decision.

Each decision carries a JSON-serialisable `SettlementReason` for agents and auditors: `code`, `message`, `provider`, `status_source`, `order_status`, `notified_status`, `confirmed_status`, `expected_amount`, `notified_amount`, `confirmed_amount`, `idempotency_key`, `recheck_required` and `error`.

```go
settler := commerce.Settler{Store: commerce.NewMemoryProcessedStore()}

d, err := settler.Settle(ctx, provider, commerce.Notification{
	Payload: body, // raw webhook body
	Order: commerce.OrderState{
		InvoiceID: order.InvoiceID,
		Amount:    commerce.IDR(order.TotalRupiah),
		Status:    order.Status,
	},
})
if err != nil {
	return err
}
switch d.Action {
case commerce.ActionSettle:
	if err := orders.MarkPaid(ctx, order.ID, d.Reason); err != nil {
		_ = settler.Store.Release(ctx, d.Reason.IdempotencyKey)
		return err
	}
case commerce.ActionApplyStatus:
	err = orders.SetStatus(ctx, order.ID, d.Status, d.Reason)
case commerce.ActionRetryLater:
	jobs.Enqueue(ctx, "recheck-payment", order.ID)
}
```

## Fees and VAT on fees

`Quote` computes the payment fee, the VAT (PPN) on that fee and who pays them, in integer minor units. Rates are data: a `FeeSchedule` per channel holds `percent_bps` (basis points, 70 = 0.70%), a `fixed` fee, `vat_bps` (1100 = 11%), an explicit `rounding` mode and optional `min`/`max` bounds on the fee before VAT (zero means no bound). Core ships no rates; load them from your configuration and update `version` whenever the gateway's rate card changes.

```json
[
  {"channel": "qris", "version": "2026-12", "percent_bps": 70, "vat_bps": 1100, "rounding": "half-up"},
  {"channel": "va_bca", "version": "2026-12", "fixed": {"minor": 4000, "currency": "IDR"}, "vat_bps": 1100, "rounding": "half-up"}
]
```

The rates above are examples, not DOKU's or any gateway's actual prices.

The fee bearer is set per product, per checkout or as the store default; the most specific non-empty level wins (`BearerSelection.Resolve`).

- `merchant`: the customer pays the subtotal; `MerchantNet = Subtotal − Fee − FeeVAT`.
- `customer`: the total is grossed up to the smallest amount whose net, after the gateway deducts fee and VAT computed on that total, is exactly the subtotal. Show `CustomerTotal − Subtotal` as its own checkout line.

All rounding happens in one place: the percentage fee and the VAT on the clamped fee are each rounded with the schedule's mode. Every `Breakdown` satisfies `CustomerTotal − Fee − FeeVAT == MerchantNet`, and records `schedule_version`, `bearer`, `bearer_rule`, `rounding` and `lines` (one explained step per figure) so an agent can explain a total line by line. Use the same `Breakdown` for the checkout, the gateway amount (`CustomerTotal`) and the payout report.

Worked examples (subtotal IDR 100,000, half-up):

| Channel | Bearer | Fee | VAT on fee | Customer pays | Merchant receives |
|---|---|---|---|---|---|
| QRIS 0.70% + 11% VAT | merchant | 700 | 77 | 100,000 | 99,223 |
| QRIS 0.70% + 11% VAT | customer | 705 (0.70% of 100,783 = 705.48) | 78 (11% of 705 = 77.55) | 100,783 | 100,000 |
| VA flat 4,000 + 11% VAT | merchant | 4,000 | 440 | 100,000 | 95,560 |
| VA flat 4,000 + 11% VAT | customer | 4,000 | 440 | 104,440 | 100,000 |

Errors are `*FeeError` with a `Code`: `invalid_input`, `invalid_schedule`, `channel_mismatch`, `bearer_unset`, `overflow` (128-bit intermediates; totals beyond int64 are rejected), `inexact` (`RoundExact` and a fractional fee), `fee_exceeds_subtotal` (merchant bearer, fee larger than the order) and `no_gross_up` (percentage plus its VAT reaches 100% with no `max` cap, so no customer total can leave the subtotal). Income tax, VAT on goods and e-Faktur are out of scope.

## Catalog and pricing

Catalog types are data plus validation; storage and rendering live elsewhere (`CatalogStore` has an in-memory implementation; database stores belong in `krewire/hub` or the application, checkout pages in `krewire/ui`).

- **Kinds**: a physical product needs `WeightGrams > 0` and an address at checkout; a digital product never needs an address and may carry an https `DeliveryURL`. `RequiredBuyerFields(kinds...)` returns `name`, `phone`, plus `email` for digital and `address` for physical.
- **Variants** carry their own SKU, stock (`TrackStock`, `Stock`) and optional `Price`; the product price is the fallback.
- **Order bumps** are offered by a product and priced only from the catalog (`Price > 0`).
- **Coupons**: `percent` (`PercentBPS`, 1-10000) or `fixed` (`Amount`), `MinOrder`, `StartsAt`/`EndsAt` (half-open window), `MaxUses`, `MaxUsesPerCustomer` (needs `Cart.CustomerKey`) and `ProductIDs` scope. Codes match case-insensitively. `CatalogStore.RedeemCoupon` re-checks the limits atomically when an order is placed.
- **Checkout fields**: types `text`, `textarea`, `number`, `email`, `phone`, `date`, `select`, `radio`, `checkbox`; keys are unique snake_case; `select`/`radio` need options.
- **Design**: layout `summary_right`, `summary_left` or `no_sidebar`, `#RRGGBB` colours, titles for the sections `buyer`, `items`, `bumps`, `payment`, `summary`, `benefits`, and a "What you get" list.
- **Success behaviour**: `page` (headline, https video, note), `redirect` (URL checked by `ValidateRedirectURL`: absolute, with a host, no credentials, scheme in the allow-list, https by default; `javascript:`, `data:` and `vbscript:` are always refused) or `whatsapp` (international number and text). Headlines and texts may use only `{{buyer_name}}`, `{{buyer_first_name}}`, `{{order_id}}`, `{{product_name}}`, `{{store_name}}` and `{{total}}`, also written `{ name }`; unknown variables fail validation and render literally, never as blanks.

`PriceCart` is pure, deterministic and integer-only. It ignores `CartLine.ClientUnitPrice` and `Cart.ClientTotal`. It returns line totals (`price_source` `variant`, `product` or `bump`), `ItemsTotal`, `BumpsTotal`, `Subtotal`, `Discount` and `Total = Subtotal - Discount` (never negative). Lines it cannot price (unknown product or variant, out of stock, bad quantity, other currency, unknown or duplicate bump) are listed in `Rejections` and turned into a `*ValidationError` by `Err()`. Every submitted coupon gets a `CouponResult` with a reason (`applied`, `unknown`, `expired`, `not_yet_valid`, `usage_limit`, `customer_limit`, `customer_required`, `min_order`, `out_of_scope`, `currency_mismatch`, `not_combinable`, `duplicate`, `invalid`); only the first valid coupon applies. Percent discounts round down and are capped at the in-scope base; fixed discounts are capped at the base. `Explain()` renders the same facts as sentences so an agent can answer "why is my total X?".

`CatalogSchema()` returns the JSON Schema (draft 2020-12) of the catalog types (`$defs`: `product`, `variant`, `order_bump`, `coupon`, `checkout_field`, `checkout_design`, `success_behavior`, `amount`). A test keeps its properties and enums in step with the Go types. Validate generated data against the schema, then with the `Validate` methods, before saving.

## Refunds

`RefundPolicy.Refund` calls `Approve` before the provider whenever the refund is above `Threshold`, in a different currency than `Threshold`, or no threshold is set. It fails closed: no approver, an error, `Approved: false` or an empty `Approver` stops the refund (`ErrRefundNotApproved`, status `rejected`) without calling the provider. The approval (`Required`, `Threshold`, `Approved`, `Approver`, `Note`, `DecidedAt`) is recorded on `RefundResponse.Approval`. Providers without `Refunder` return `ErrRefundUnsupported`.

The Midtrans adapter does not implement `Refunder` yet; its refund API must be added from the official Midtrans documentation in a follow-up.

## Invoice IDs

Providers limit invoice ID length and characters; these limits are provider-specific, so verify them against the provider's documentation. `InvoiceIDMapper` issues IDs of at most `MaxLength` bytes drawn uniformly from `Alphabet` (default Crockford base32) after an optional `Prefix`, binds them to your order code and resolves them back. Configurations with under 32 bits of randomness are rejected; collisions are retried against the store. `Issue` is idempotent per order code.

```go
ids, _ := commerce.NewInvoiceIDMapper(commerce.InvoiceIDConfig{MaxLength: 20, Prefix: "KW"}, &commerce.MemoryInvoiceIDStore{})
invoiceID, _ := ids.Issue(ctx, "ORDER/2026-12/000123")
orderCode, _ := ids.Resolve(ctx, invoiceID)
```

## Testing adapters

`commercetest.Server` is an `httptest` fake payment API. Point the adapter's API base at it (directly or through `<PROVIDER>_API_BASE` with `Setenv`), register the provider's wire format with `Handle` or `JSON`, inject `429`/`5xx` with `Fail` and assert on `Requests()`. `commercetest.Provider` is an in-memory `Provider` and `Refunder` for testing code that calls `Settle` or `RefundPolicy`. `commercetest.DOKUServer` is a DOKU-shaped fake on `Server` (create payment, status, cancellation, SNAP B2B token, signature checks) with helpers that build signed Checkout and SNAP notifications.

## DOKU Checkout

`DOKUProvider` implements `Provider` for DOKU Checkout using the standard library only. It does not implement `Refunder`: DOKU documents no generic refund API for Checkout orders, only per-channel ones (for example cards), which need channel-specific data.

```go
ids, _ := commerce.NewInvoiceIDMapper(commerce.DOKUInvoiceIDConfig(30, "KW"), invoiceStore)
doku, err := commerce.NewDOKUProvider(commerce.DOKUConfig{
	ClientID:          os.Getenv("DOKU_CLIENT_ID"),
	SecretKey:         os.Getenv("DOKU_SECRET_KEY"),
	Environment:       commerce.DOKUSandbox,       // or commerce.DOKUProduction
	APIBase:           os.Getenv("DOKU_API_BASE"), // optional, e.g. a fake server in tests
	EnabledChannels:   []string{"QRIS", "VIRTUAL_ACCOUNT_BCA", "VIRTUAL_ACCOUNT_BRI"},
	InvoiceIDs:        ids,
	SNAPPrivateKeyPEM: os.Getenv("DOKU_SNAP_PRIVATE_KEY"), // optional: enables SNAP tokens
})
res, err := doku.CreatePayment(ctx, commerce.PaymentRequest{OrderID: "ORDER/2026-12/000123",
	Amount: commerce.IDR(breakdown.CustomerTotal.Minor), Method: commerce.PaymentMethodQRIS})
// redirect the customer to res.PaymentURL; store res.OrderID as the order's InvoiceID

// notification handler
payload, err := commerce.ReadDOKUNotification(r, 0)
d, err := settler.Settle(ctx, doku, commerce.Notification{Payload: payload, Order: order})
```

- **Start-up validation**: empty `ClientID`/`SecretKey`, a missing environment, an empty channel allow-list, an unparsable SNAP key, a production environment pointed at a sandbox host or a sandbox environment pointed at `api.doku.com` are rejected with explicit messages that never contain credential values.
- **Channels**: `EnabledChannels` lists DOKU `payment_method_types` values activated for the merchant. `PaymentRequest.Method` selects the enabled channels of that kind (QRIS, `VIRTUAL_ACCOUNT_*`, `CREDIT_CARD`, `EMONEY_*`, `ONLINE_TO_OFFLINE_*`); `Metadata[DOKUChannelsKey]` names them exactly. Anything outside the allow-list fails with `ErrChannelNotEnabled` before any network call. Channels such as QRIS, cards, BCA and e-wallets need DOKU's own merchant review; until DOKU activates them, requests fail even when the integration is correct.
- **Invoice numbers**: DOKU allows 64 characters, or 30 while the card channel is active, and some channels refuse symbols. Use `DOKUInvoiceIDConfig(30, prefix)` with `InvoiceIDMapper`; `PaymentResponse.OrderID` is then the DOKU invoice number and `Resolve` maps it back. Without a mapper, order IDs longer than `InvoiceMaxLength` (default 30) are rejected.
- **Amounts**: `order.amount` and line-item prices are sent as integer rupiah; only IDR is accepted, and line items must add up to the amount, as DOKU requires.
- **Settlement**: a notification is only a trigger. `GetStatus` (`GET /orders/v1/status/{invoice}`) must confirm `SUCCESS` before `Settle` returns `settle`. `FAILED` maps to pending, because with Checkout the customer may retry with another method; `EXPIRED` maps to expired; `REFUNDED`/`VOIDED` map to cancelled. DOKU events use invoice-level idempotency (empty `TransactionID`), so Checkout and SNAP notifications for the same payment deduplicate.
- **Notifications**: DOKU signs headers and the request path, so the payload is an envelope built by `ReadDOKUNotification`. Checkout notifications (`Signature` header, also used for QRIS paid through SNAP) and SNAP virtual-account and direct-debit notifications (`X-SIGNATURE`) are verified with constant-time comparison; a missing or wrong signature is rejected. Answer Checkout notifications with any 2xx and SNAP ones with `DOKUSNAPAck("2002500")` (VA) or `DOKUSNAPAck("2005600")` (direct debit).
- **SNAP tokens**: `SNAPAccessToken` caches the B2B token, refreshes it `TokenRefreshSkew` (default 60s) before expiry, and concurrent callers share one refresh. Failures match `ErrDOKUAuth`. `SNAPRequest` signs SNAP calls (VA, QRIS, direct-debit status) with the cached token.
- **Secrets**: errors carry only the HTTP status, DOKU's response code and messages, never raw bodies, signatures, tokens or keys; events keep a redacted signature.
- **Readiness**: `Readiness()` returns environment, API base, enabled channels, which credentials are present (booleans), SNAP token state and the last successful status call and last status error, without making a network call.

Sources (developers.doku.com, read 2026-12-11): Checkout backend integration (`/accept-payments/doku-checkout/integration-guide/backend-integration`), supported payment methods (`/accept-payments/doku-checkout/configuration/supported-payment-methods`), non-SNAP signature (`/get-started-with-doku-api/signature-component/non-snap/...`), SNAP symmetric signature (`/get-started-with-doku-api/signature-component/snap/symmetric-signature`), B2B token (`/accept-payments/direct-api/snap/integration-guide/get-token-api/b2b`), status APIs (`/get-started-with-doku-api/check-status-api/non-snap` and `/snap`), notification samples and best practice (`/get-started-with-doku-api/notification/...`) and cancel order (`/accept-payments/doku-checkout/order-and-notification-handling/cancel-order-api`).

Verify against provider docs (left configurable or flagged in code):

- Which access token SNAP notifications are signed with: the bearer token in the notification (`SNAPTokenFromHeader`, default) or the merchant's own B2B token (`SNAPTokenOwn`). DOKU's docs and SDKs disagree.
- Whether SNAP symmetric signatures use the Checkout secret key (`SNAPSecretKey` defaults to `SecretKey`).
- The SNAP `X-TIMESTAMP` zone: samples use `+07:00`, one field description says UTC (`SNAPTimestampZone`).
- Whether the SNAP VA acknowledgement must echo `virtualAccountData`.
- That `transaction.original_request_id` from the status API is the `payment.original_request_id` the cancel API expects.
- That the Checkout status API reports payments whose notifications arrive in SNAP format; if it does not, `Settle` returns `retry-later` rather than settling.
- DOKU's merchant-side SNAP token endpoint (DOKU calling the merchant for a token) is not documented publicly and is not implemented.

## Example (Midtrans)

```go
package main

import (
	"context"
	"fmt"
	"os"

	"github.com/krewire/krewire/commerce"
	"github.com/krewire/krewire/model"
)

func main() {
	provider, err := commerce.NewMidtransProvider(commerce.MidtransConfig{
		ServerKey:    os.Getenv("MIDTRANS_SERVER_KEY"),
		ClientKey:    os.Getenv("MIDTRANS_CLIENT_KEY"),
		IsProduction: os.Getenv("MIDTRANS_IS_PRODUCTION") == "true",
		APIBase:      os.Getenv("MIDTRANS_API_BASE"), // optional override, e.g. a fake server in tests
	})
	if err != nil {
		panic(err)
	}

	res, err := provider.CreatePayment(context.Background(), commerce.PaymentRequest{
		OrderID: "INV-202610-001",
		Amount:  commerce.IDR(150000),
		Tier:        model.TierPro,
		Customer: commerce.CustomerDetail{
			FirstName: "Budi",
			Email:     "budi@example.com",
		},
		CallbackURL: "https://cloud.krewire.com/billing/callback",
	})
	if err != nil {
		panic(err)
	}

	fmt.Printf("Payment Snap URL: %s\n", res.PaymentURL)
}
```

## Security & Verification

All incoming webhook payloads are verified using SHA-512 with the merchant's `ServerKey` before processing (`SHA512(order_id + status_code + gross_amount + server_key)`).
- **Constant-Time Verification (Pillar S1: Secure)**: Signatures are compared using `crypto/subtle.ConstantTimeCompare` to guarantee immunity against timing side-channel attacks.
- **Fail-Closed Policy**: If the signature header is missing or does not match exactly, the webhook returns an unauthorized error immediately. Never disable signature checks in production.
- **Signature evidence**: `WebhookEvent.SignatureVerified` is true only when a server key was configured and the signature matched. Without a server key the Midtrans adapter accepts payloads unverified, so `Settle` never treats them as evidence.
- **Amounts on the wire**: `gross_amount` and item prices are rendered from integer minor units; amounts finer than the currency's minor unit (for example fractional rupiah) are rejected locally with `RoundExact`.
