// Package mail composes go.krewire.com/messaging/mail into the Krewire Framework
// mailer port with swappable memory and SMTP drivers.
package mail

import (
	"go.krewire.com/messaging/mail"
)

// Mailer is re-exported from go.krewire.com/messaging/mail Driver interface for swappable mail backends.
type Mailer = mail.Driver

// Message is re-exported from go.krewire.com/messaging/mail.
type Message = mail.Message

// NewMessage constructs an empty fluent email Message.
func NewMessage() *Message {
	return mail.NewMessage()
}

// NewMemory returns an in-memory Mailer suitable for local dev and tests.
func NewMemory() *mail.MemoryDriver {
	return mail.NewMemoryDriver()
}
