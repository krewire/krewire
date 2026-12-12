package whatsapp

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/krewire/krewire/commerce"
)

// ConversationStatus is the inbox state of a conversation.
type ConversationStatus string

const (
	StatusOpen    ConversationStatus = "open"    // needs a reply
	StatusPending ConversationStatus = "pending" // waiting for the customer or another team
	StatusClosed  ConversationStatus = "closed"  // done; a new inbound message reopens it
)

// Conversation is one contact's thread with one store's business number.
type Conversation struct {
	ID            string             `json:"id"`
	StoreID       string             `json:"store_id"`
	Sender        string             `json:"sender"`  // business number ID
	Contact       string             `json:"contact"` // E.164
	ContactName   string             `json:"contact_name,omitempty"`
	Status        ConversationStatus `json:"status"`
	Assignee      string             `json:"assignee,omitempty"`
	LastInboundAt time.Time          `json:"last_inbound_at,omitzero"`
	UpdatedAt     time.Time          `json:"updated_at"`
}

// Direction tells who wrote an inbox message.
type Direction string

const (
	Inbound  Direction = "inbound"
	Outbound Direction = "outbound"
)

// MessageState is the inbox state of a message.
type MessageState string

const (
	MessageReceived  MessageState = "received"
	MessageDraft     MessageState = "draft"
	MessageQueued    MessageState = "queued"
	MessageSent      MessageState = "sent"
	MessageDelivered MessageState = "delivered"
	MessageRead      MessageState = "read"
	MessageFailed    MessageState = "failed" // provider-reported, or dead-lettered
)

// InboxMessage is one message in a conversation.
type InboxMessage struct {
	ID             string       `json:"id"`
	StoreID        string       `json:"store_id"`
	ConversationID string       `json:"conversation_id"`
	Direction      Direction    `json:"direction"`
	Author         Staff        `json:"author,omitzero"` // empty for inbound
	Text           string       `json:"text"`
	ProviderID     string       `json:"provider_id,omitempty"`
	State          MessageState `json:"state"`
	Automated      bool         `json:"automated,omitempty"` // sent by an agent under the auto-reply policy
	Error          string       `json:"error,omitempty"`
	CreatedAt      time.Time    `json:"created_at"`
}

// Filter narrows ListConversations.
type Filter struct {
	Status   ConversationStatus
	Assignee string
}

// InboxStore persists conversations and messages. Every read takes the
// store ID and must not return another store's records (ErrNotFound).
type InboxStore interface {
	PutConversation(ctx context.Context, c Conversation) error
	GetConversation(ctx context.Context, storeID, id string) (Conversation, error)
	FindConversation(ctx context.Context, storeID, sender, contact string) (Conversation, error)
	ListConversations(ctx context.Context, storeID string, f Filter) ([]Conversation, error)
	// AddMessage stores m and reports false (storing nothing) when a message
	// with the same non-empty ProviderID exists: the second line of defence
	// against replayed webhooks.
	AddMessage(ctx context.Context, m InboxMessage) (bool, error)
	PutMessage(ctx context.Context, m InboxMessage) error
	GetMessage(ctx context.Context, storeID, id string) (InboxMessage, error)
	Messages(ctx context.Context, storeID, conversationID string) ([]InboxMessage, error)
}

// Router maps a provider business number to the store that owns it.
type Router func(ctx context.Context, provider, sender string) (storeID string, err error)

// DefaultWindow is the customer service window: free-form replies are
// allowed this long after the contact's last message (Meta: 24 hours).
const DefaultWindow = 24 * time.Hour

// ErrWindowClosed means a free-form reply was attempted outside the
// customer service window; send an approved template instead.
var ErrWindowClosed = errors.New("whatsapp: customer service window closed; send a template")

// Inbox is the shared team inbox. Every staff-facing method authorizes
// through Access first and reads only the addressed store.
type Inbox struct {
	Store    InboxStore
	Contacts ContactStore
	Policies PolicyStore
	Outbox   Outbox
	Access   Access
	Evidence EvidenceSink
	Route    Router
	// Keywords changes consent from inbound text; nil uses DefaultKeywords.
	Keywords *Keywords
	Window   time.Duration // default DefaultWindow
	Now      func() time.Time
	NewID    func() string
}

func (in *Inbox) now() time.Time {
	if in.Now != nil {
		return in.Now().UTC()
	}
	return time.Now().UTC()
}

func (in *Inbox) id() string {
	if in.NewID != nil {
		return in.NewID()
	}
	return newID()
}

// Ingest applies one inbound event; use it as a Receiver Sink. A message
// finds or opens the contact's conversation (reopening a closed one),
// appends the message once per provider ID and applies opt-out/opt-in
// keywords. A status updates the outbox item and the inbox message.
func (in *Inbox) Ingest(ctx context.Context, e Event) error {
	switch e.Kind {
	case EventStatus:
		return in.applyStatus(ctx, e)
	case EventMessage:
	default:
		return nil
	}
	storeID, err := in.Route(ctx, e.Provider, e.Sender)
	if err != nil {
		return err
	}
	from, err := commerce.NormalizePhone(e.From)
	if err != nil {
		return err
	}
	at := e.At
	if at.IsZero() {
		at = in.now()
	}
	c, err := in.Store.FindConversation(ctx, storeID, e.Sender, from)
	switch {
	case errors.Is(err, ErrNotFound):
		c = Conversation{ID: in.id(), StoreID: storeID, Sender: e.Sender, Contact: from}
	case err != nil:
		return err
	}
	added, err := in.Store.AddMessage(ctx, InboxMessage{ID: in.id(), StoreID: storeID, ConversationID: c.ID,
		Direction: Inbound, Text: e.Text, ProviderID: e.ID, State: MessageReceived, CreatedAt: at})
	if err != nil || !added {
		return err
	}
	if e.ContactName != "" {
		c.ContactName = e.ContactName
	}
	if c.Status == "" || c.Status == StatusClosed || c.Status == StatusPending {
		c.Status = StatusOpen
	}
	c.LastInboundAt, c.UpdatedAt = at, in.now()
	if err := in.Store.PutConversation(ctx, c); err != nil {
		return err
	}
	kw := DefaultKeywords
	if in.Keywords != nil {
		kw = *in.Keywords
	}
	if consent := kw.Match(e.Text); consent != ConsentUnknown && in.Contacts != nil {
		_, err = SetConsent(ctx, in.Contacts, storeID, from, consent, "keyword", at)
	}
	return err
}

func (in *Inbox) applyStatus(ctx context.Context, e Event) error {
	if in.Outbox == nil {
		return nil
	}
	it, err := in.Outbox.ByProviderID(ctx, e.ID)
	if errors.Is(err, ErrNotFound) {
		return nil // not ours, or sent outside this outbox
	}
	if err != nil {
		return err
	}
	if e.Status.rank() <= it.Delivery.rank() {
		return nil // late or out-of-order status
	}
	it.Delivery, it.UpdatedAt = e.Status, in.now()
	if e.Status == DeliveryFailed {
		it.State, it.Reason = ItemFailed, strings.TrimSpace(e.ErrorCode+" "+e.ErrorText)
	}
	if err := in.Outbox.Update(ctx, it); err != nil {
		return err
	}
	return in.Track(ctx, it)
}

// Track mirrors an outbox item's state onto its inbox message; set it as
// Dispatcher.OnUpdate.
func (in *Inbox) Track(ctx context.Context, it Item) error {
	if it.MessageID == "" {
		return nil
	}
	m, err := in.Store.GetMessage(ctx, it.StoreID, it.MessageID)
	if err != nil {
		return err
	}
	m.ProviderID, m.Error = it.ProviderID, it.Reason
	m.State = itemMessageState(it)
	return in.Store.PutMessage(ctx, m)
}

func itemMessageState(it Item) MessageState {
	switch {
	case it.State == ItemDead || it.State == ItemFailed || it.State == ItemSkipped:
		return MessageFailed
	case it.Delivery == DeliveryRead || it.Delivery == DeliveryPlayed:
		return MessageRead
	case it.Delivery == DeliveryDelivered:
		return MessageDelivered
	case it.State == ItemSent:
		return MessageSent
	}
	return MessageQueued
}

// List returns the store's conversations, newest first.
func (in *Inbox) List(ctx context.Context, s Staff, storeID string, f Filter) ([]Conversation, error) {
	if err := in.Access.Authorize(ctx, s, ActList, storeID); err != nil {
		return nil, err
	}
	cs, err := in.Store.ListConversations(ctx, storeID, f)
	if err != nil {
		return nil, err
	}
	out := cs[:0]
	for _, c := range cs { // defence in depth against a mis-scoped store
		if c.StoreID == storeID {
			out = append(out, c)
		}
	}
	return out, nil
}

// Get returns a conversation of storeID with its messages. A conversation
// of another store is ErrNotFound, never disclosed.
func (in *Inbox) Get(ctx context.Context, s Staff, storeID, id string) (Conversation, []InboxMessage, error) {
	if err := in.Access.Authorize(ctx, s, ActRead, storeID); err != nil {
		return Conversation{}, nil, err
	}
	c, err := in.conversation(ctx, storeID, id)
	if err != nil {
		return c, nil, err
	}
	ms, err := in.Store.Messages(ctx, storeID, id)
	return c, ms, err
}

func (in *Inbox) conversation(ctx context.Context, storeID, id string) (Conversation, error) {
	c, err := in.Store.GetConversation(ctx, storeID, id)
	if err == nil && c.StoreID != storeID {
		return Conversation{}, ErrNotFound
	}
	return c, err
}

func (in *Inbox) update(ctx context.Context, s Staff, storeID, id string, fn func(*Conversation) error) (Conversation, error) {
	if err := in.Access.Authorize(ctx, s, ActUpdate, storeID); err != nil {
		return Conversation{}, err
	}
	c, err := in.conversation(ctx, storeID, id)
	if err != nil {
		return c, err
	}
	if err := fn(&c); err != nil {
		return c, err
	}
	c.UpdatedAt = in.now()
	return c, in.Store.PutConversation(ctx, c)
}

// Assign gives the conversation to a staff member ("" unassigns).
func (in *Inbox) Assign(ctx context.Context, s Staff, storeID, id, assignee string) (Conversation, error) {
	return in.update(ctx, s, storeID, id, func(c *Conversation) error { c.Assignee = assignee; return nil })
}

// SetStatus moves the conversation to open, pending or closed.
func (in *Inbox) SetStatus(ctx context.Context, s Staff, storeID, id string, st ConversationStatus) (Conversation, error) {
	return in.update(ctx, s, storeID, id, func(c *Conversation) error {
		if st != StatusOpen && st != StatusPending && st != StatusClosed {
			return &commerce.ValidationError{Fields: []commerce.FieldError{{Field: "status", Code: "invalid", Message: fmt.Sprintf("unknown status %q", st)}}}
		}
		c.Status = st
		return nil
	})
}
