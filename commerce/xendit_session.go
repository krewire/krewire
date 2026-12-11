package commerce

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/krewire/krewire/errs"
)

const (
	xenditDocSession   = "https://docs.xendit.co/apidocs/get-session"
	xenditDocLifecycle = "https://docs.xendit.co/docs/payment-sessions-overview"

	// XenditSessionStatusObject is the Object of XenditStatusMap rows.
	XenditSessionStatusObject = "payment_session.status"
)

// XenditStatusMap maps every documented Payment Session status (the
// Payment_Session_SessionStatus enum of create/get-session and the session
// webhook) onto one PaymentStatus. Any other value is an *UnknownStatusError.
var XenditStatusMap = []StatusMapping{
	{Provider: ProviderXendit, Object: XenditSessionStatusObject, ProviderStatus: "ACTIVE", Status: StatusPending,
		DocURL: xenditDocSession, Note: "awaiting customer action; failed attempts may be retried in the same session"},
	{Provider: ProviderXendit, Object: XenditSessionStatusObject, ProviderStatus: "COMPLETED", Status: StatusSettled,
		DocURL: xenditDocSession, Note: "the session's payment succeeded (session_type PAY, capture_method AUTOMATIC)"},
	{Provider: ProviderXendit, Object: XenditSessionStatusObject, ProviderStatus: "EXPIRED", Status: StatusExpired,
		DocURL: xenditDocLifecycle, Note: "expires_at reached; cannot be reactivated"},
	{Provider: ProviderXendit, Object: XenditSessionStatusObject, ProviderStatus: "CANCELED", Status: StatusCancelled,
		DocURL: xenditDocLifecycle, Note: "cancelled through the cancel API; cannot be reactivated"},
}

// XenditRefundStatusMap maps the documented refund statuses
// (Payments_API_V3RefundStatus of https://docs.xendit.co/apidocs/create-a-refund)
// onto RefundStatus.
var XenditRefundStatusMap = map[string]RefundStatus{
	"SUCCEEDED": RefundSucceeded,
	"PENDING":   RefundPending,
	"FAILED":    RefundFailed,
}

// PaymentRequest.Metadata keys read by XenditProvider.
const (
	// XenditChannelsKey: comma-separated allowed_payment_channels for one
	// payment; must be a subset of XenditConfig.AllowedChannels when set.
	XenditChannelsKey = "xendit.allowed_payment_channels"
	// XenditCancelURLKey: cancel_return_url of the hosted page.
	XenditCancelURLKey = "xendit.cancel_return_url"
	// XenditDescriptionKey: session description (1-1000 characters).
	XenditDescriptionKey = "xendit.description"
	// XenditRefundReasonKey (RefundRequest.Metadata): FRAUDULENT, DUPLICATE,
	// REQUESTED_BY_CUSTOMER (default), CANCELLATION or OTHERS.
	XenditRefundReasonKey = "xendit.refund_reason"
)

var xenditRefundReasons = []string{"FRAUDULENT", "DUPLICATE", "REQUESTED_BY_CUSTOMER", "CANCELLATION", "OTHERS"}

// Wire format of POST /sessions (https://docs.xendit.co/apidocs/create-session).
type xenditSessionRequest struct {
	ReferenceID            string            `json:"reference_id"`
	SessionType            string            `json:"session_type"`
	Mode                   string            `json:"mode"`
	Amount                 json.Number       `json:"amount"`
	Currency               string            `json:"currency"`
	Country                string            `json:"country"`
	CaptureMethod          string            `json:"capture_method"`
	AllowedPaymentChannels []string          `json:"allowed_payment_channels,omitempty"`
	ExpiresAt              string            `json:"expires_at,omitempty"`
	Description            string            `json:"description,omitempty"`
	Items                  []xenditItem      `json:"items,omitempty"`
	SuccessReturnURL       string            `json:"success_return_url,omitempty"`
	CancelReturnURL        string            `json:"cancel_return_url,omitempty"`
	Metadata               map[string]string `json:"metadata,omitempty"`
}

type xenditItem struct {
	ReferenceID   string      `json:"reference_id"`
	Type          string      `json:"type"`
	Name          string      `json:"name"`
	NetUnitAmount json.Number `json:"net_unit_amount"`
	Quantity      int         `json:"quantity"`
	Category      string      `json:"category"`
}

// xenditSession is the session object returned by create, get and cancel
// and sent as webhook data.
type xenditSession struct {
	PaymentSessionID string      `json:"payment_session_id"`
	ReferenceID      string      `json:"reference_id"`
	SessionType      string      `json:"session_type"`
	Status           string      `json:"status"`
	Amount           json.Number `json:"amount"`
	Currency         string      `json:"currency"`
	ExpiresAt        string      `json:"expires_at"`
	PaymentLinkURL   string      `json:"payment_link_url"`
	PaymentID        string      `json:"payment_id"`
}

func (s xenditSession) status() (PaymentStatus, error) {
	if s.SessionType != "" && s.SessionType != "PAY" {
		return "", errs.FailureError(fmt.Sprintf("xendit: session_type %q is not PAY", s.SessionType))
	}
	return MapProviderStatus(XenditStatusMap, ProviderXendit, XenditSessionStatusObject, s.Status)
}

func (s xenditSession) amount() (Amount, error) {
	if s.Amount == "" {
		return Amount{}, nil
	}
	return ParseAmount(s.Amount.String(), currencyOrDefault(s.Currency), RoundExact)
}

func (s xenditSession) response() (*PaymentResponse, error) {
	st, err := s.status()
	if err != nil {
		return nil, err
	}
	amount, err := s.amount()
	if err != nil {
		return nil, errs.FailureError("xendit: session amount is not exact in its currency")
	}
	out := &PaymentResponse{OrderID: s.PaymentSessionID, TransactionID: s.PaymentID, PaymentURL: s.PaymentLinkURL,
		Status: st, Amount: amount}
	if t, err := time.Parse(time.RFC3339, s.ExpiresAt); err == nil {
		out.ExpiryTime = t
	}
	return out, nil
}

// CreatePayment creates a PAY session in PAYMENT_LINK mode with
// reference_id = req.OrderID and returns the hosted payment_link_url.
// PaymentResponse.OrderID is the payment_session_id: store it as the order's
// OrderState.InvoiceID for GetStatus, Settle, CancelPayment and Refund.
// Xendit documents no idempotency header for sessions, so this call is not
// retried; an abandoned session expires on its own or can be cancelled.
func (p *XenditProvider) CreatePayment(ctx context.Context, req PaymentRequest) (*PaymentResponse, error) {
	if p.cfg.ReadOnly {
		return nil, fmt.Errorf("xendit create payment: %w", ErrProviderReadOnly)
	}
	ref := strings.TrimSpace(req.OrderID)
	if ref == "" || len(ref) > xenditReferenceMax {
		return nil, errs.UsageError("xendit: order_id (reference_id) must be 1-64 characters")
	}
	amount, err := req.ResolveAmount(RoundExact)
	if err != nil {
		return nil, err
	}
	if !containsString(xenditCurrencies, string(amount.Currency)) {
		return nil, errs.UsageError(fmt.Sprintf("xendit: currency %s is not supported by sessions", amount.Currency))
	}
	if amount.Minor <= 0 {
		return nil, errs.UsageError("xendit: amount must be greater than zero")
	}
	channels, err := p.channels(req)
	if err != nil {
		return nil, err
	}
	body := xenditSessionRequest{ReferenceID: ref, SessionType: "PAY", Mode: "PAYMENT_LINK",
		Amount: json.Number(amount.Decimal()), Currency: string(amount.Currency), Country: p.cfg.Country,
		CaptureMethod: "AUTOMATIC", AllowedPaymentChannels: channels, SuccessReturnURL: req.CallbackURL,
		CancelReturnURL: req.Metadata[XenditCancelURLKey], Description: req.Metadata[XenditDescriptionKey]}
	if p.cfg.SessionTTL > 0 {
		body.ExpiresAt = p.cfg.Now().Add(p.cfg.SessionTTL).UTC().Format(time.RFC3339)
	}
	for _, it := range req.Items {
		price, err := it.ResolveUnitPrice(amount.Currency, RoundExact)
		if err != nil {
			return nil, err
		}
		if it.ID == "" || it.Name == "" || it.Quantity < 1 || price.Currency != amount.Currency || price.Minor < 0 {
			return nil, errs.UsageError(fmt.Sprintf("xendit: item %q needs an id, a name, a quantity of at least 1 and a %s price",
				it.ID, amount.Currency))
		}
		cat := it.Category
		if cat == "" {
			cat = p.cfg.ItemCategory
		}
		body.Items = append(body.Items, xenditItem{ReferenceID: it.ID, Type: p.cfg.ItemType, Name: it.Name,
			NetUnitAmount: json.Number(price.Decimal()), Quantity: it.Quantity, Category: cat})
	}
	var s xenditSession
	if err := p.call(ctx, "create session", http.MethodPost, xenditSessionsPath, body, nil, &s); err != nil {
		return nil, err
	}
	if !strings.HasPrefix(s.PaymentSessionID, xenditSessionPrefix) || s.PaymentLinkURL == "" {
		return nil, errs.FailureError("xendit create session: response has no payment_session_id or payment_link_url")
	}
	if s.ReferenceID != "" && s.ReferenceID != ref {
		return nil, errs.FailureError("xendit create session: response is for another reference_id")
	}
	// Test-mode links are on checkout-staging.xendit.co or dev.xen.to (the
	// payment_link_url example of create-session).
	if u, err := url.Parse(s.PaymentLinkURL); err == nil && p.cfg.Environment == XenditLive &&
		(strings.Contains(u.Host, "staging") || u.Host == "dev.xen.to") {
		return nil, errs.FailureError("xendit create session: live environment received a test-mode payment link")
	}
	out, err := s.response()
	if err != nil {
		return nil, err
	}
	if out.Amount.IsZero() {
		out.Amount = amount
	}
	return out, nil
}

func (p *XenditProvider) channels(req PaymentRequest) ([]string, error) {
	list := req.Metadata[XenditChannelsKey]
	if list == "" {
		return p.cfg.AllowedChannels, nil
	}
	var out []string
	for _, ch := range strings.Split(list, ",") {
		ch = strings.ToUpper(strings.TrimSpace(ch))
		if len(p.cfg.AllowedChannels) > 0 && !containsString(p.cfg.AllowedChannels, ch) {
			return nil, fmt.Errorf("xendit channel %q: %w", ch, ErrChannelNotEnabled)
		}
		out = append(out, ch)
	}
	return out, nil
}

func xenditSessionPath(sessionID string) (string, error) {
	if !strings.HasPrefix(sessionID, xenditSessionPrefix) || len(sessionID) != xenditSessionIDLen {
		return "", errs.UsageError("xendit: expected a payment_session_id (ps-…, 27 characters) as returned in PaymentResponse.OrderID")
	}
	return xenditSessionsPath + "/" + url.PathEscape(sessionID), nil
}

func (p *XenditProvider) session(ctx context.Context, sessionID string) (xenditSession, error) {
	var s xenditSession
	path, err := xenditSessionPath(sessionID)
	if err != nil {
		return s, err
	}
	err = p.call(ctx, "get session", http.MethodGet, path, nil, nil, &s)
	if err == nil && s.PaymentSessionID != "" && s.PaymentSessionID != sessionID {
		err = errs.FailureError("xendit get session: response is for another session")
	}
	return s, err
}

// GetStatus queries GET /sessions/{session_id}. orderID is the
// payment_session_id. An undocumented status is an *UnknownStatusError, so
// Settle retries instead of settling. It works in read-only mode.
func (p *XenditProvider) GetStatus(ctx context.Context, orderID string) (*PaymentResponse, error) {
	s, err := p.session(ctx, orderID)
	var out *PaymentResponse
	if err == nil {
		out, err = s.response()
	}
	p.recordStatus(err)
	return out, err
}

// CancelPayment cancels an ACTIVE session with POST
// /sessions/{session_id}/cancel. Xendit answers 422 INVALID_SESSION_STATUS
// for sessions that are no longer ACTIVE.
func (p *XenditProvider) CancelPayment(ctx context.Context, orderID string) error {
	path, err := xenditSessionPath(orderID)
	if err != nil {
		return err
	}
	return p.call(ctx, "cancel session", http.MethodPost, path+"/cancel", nil, nil, nil)
}

type xenditRefundRequest struct {
	ReferenceID string      `json:"reference_id"`
	PaymentID   string      `json:"payment_id"`
	Amount      json.Number `json:"amount,omitempty"`
	Reason      string      `json:"reason"`
}

type xenditRefund struct {
	RefundID string      `json:"refund_id"`
	Status   string      `json:"status"`
	Amount   json.Number `json:"amount"`
	Currency string      `json:"currency"`
}

// Refund refunds a completed session's payment with POST /v3/refunds. The
// payment_id is req.TransactionID or, when empty, read from the session.
// req.IdempotencyKey is required and becomes the refund reference_id. Xendit
// supports refunds for eligible card, e-wallet, direct debit and QR payments;
// other channels fail with an error matching ErrRefundUnsupported.
func (p *XenditProvider) Refund(ctx context.Context, req RefundRequest) (*RefundResponse, error) {
	if strings.TrimSpace(req.IdempotencyKey) == "" || len(req.IdempotencyKey) > 255 {
		return nil, errs.UsageError("xendit refund: idempotency_key (refund reference_id) must be 1-255 characters")
	}
	if err := req.Amount.Validate(); err != nil {
		return nil, err
	}
	if req.Amount.Minor <= 0 {
		return nil, errs.UsageError("xendit refund: amount must be greater than zero")
	}
	reason := req.Metadata[XenditRefundReasonKey]
	if reason == "" {
		reason = "REQUESTED_BY_CUSTOMER"
	}
	if !containsString(xenditRefundReasons, reason) {
		return nil, errs.UsageError(fmt.Sprintf("xendit refund: reason must be one of %s", strings.Join(xenditRefundReasons, ", ")))
	}
	paymentID := req.TransactionID
	if paymentID == "" {
		s, err := p.session(ctx, req.OrderID)
		if err != nil {
			return nil, err
		}
		if st, err := s.status(); err != nil || st != StatusSettled || s.PaymentID == "" {
			return nil, errs.UsageError("xendit refund: session is not COMPLETED with a payment_id")
		}
		if a, err := s.amount(); err == nil && !a.IsZero() && a.Currency != req.Amount.Currency {
			return nil, errs.UsageError("xendit refund: currency differs from the payment's currency")
		}
		paymentID = s.PaymentID
	}
	body := xenditRefundRequest{ReferenceID: req.IdempotencyKey, PaymentID: paymentID,
		Amount: json.Number(req.Amount.Decimal()), Reason: reason}
	var r xenditRefund
	if err := p.call(ctx, "refund", http.MethodPost, xenditRefundsPath, body,
		map[string]string{"api-version": p.cfg.RefundAPIVersion}, &r); err != nil {
		return nil, err
	}
	st, ok := XenditRefundStatusMap[r.Status]
	if !ok {
		return nil, &UnknownStatusError{Provider: ProviderXendit, Object: "refund.status", ProviderStatus: r.Status}
	}
	out := &RefundResponse{RefundID: r.RefundID, OrderID: req.OrderID, Amount: req.Amount, Status: st}
	if r.Amount != "" {
		a, err := ParseAmount(r.Amount.String(), Currency(r.Currency), RoundExact)
		if r.Currency == "" {
			a, err = ParseAmount(r.Amount.String(), req.Amount.Currency, RoundExact)
		}
		if err != nil {
			return nil, errs.FailureError("xendit refund: refund amount is not exact in its currency")
		}
		out.Amount = a
	}
	return out, nil
}
