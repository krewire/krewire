# `commerce`

Import: `github.com/krewire/krewire/commerce`

## Purpose

Payment gateway integration, payment tokenization, and webhook notification verification for Krewire monetization (Model C). Provides provider abstractions with first-class support for Midtrans (Snap API, Core API, and SHA-512 signature verification for QRIS, Virtual Accounts, E-Wallets, and Credit Cards).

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

`commercetest.Server` is an `httptest` fake payment API. Point the adapter's API base at it (directly or through `<PROVIDER>_API_BASE` with `Setenv`), register the provider's wire format with `Handle` or `JSON`, inject `429`/`5xx` with `Fail` and assert on `Requests()`. `commercetest.Provider` is an in-memory `Provider` and `Refunder` for testing code that calls `Settle` or `RefundPolicy`.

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
