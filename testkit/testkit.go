// Package testkit integrates Krewire Test (github.com/krewire/test) with
// Krewire Framework applications for expressive, zero-lock-in HTTP and BDD testing.
package testkit

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/krewire/krewire"
	krewtest "github.com/krewire/test"
)

// Client wraps a booted Krewire Framework Application for testing with Krewire Test.
type Client struct {
	t   *testing.T
	app *krewire.Application
}

// New boots app (failing t on boot error) and returns a test Client.
func New(t *testing.T, app *krewire.Application) *Client {
	t.Helper()
	if err := app.Boot(context.Background()); err != nil {
		t.Fatalf("boot framework app: %v", err)
	}
	return &Client{t: t, app: app}
}

// Describe delegates to krewtest.Describe for BDD-style test grouping.
func Describe(t *testing.T, name string, fn func(s *krewtest.Suite)) {
	t.Helper()
	krewtest.Describe(t, name, fn)
}

// Get performs an HTTP GET against path on the application and returns the recorder.
func (c *Client) Get(path string) *httptest.ResponseRecorder {
	c.t.Helper()
	req := httptest.NewRequest(http.MethodGet, path, nil)
	rec := httptest.NewRecorder()
	c.app.ServeHTTP(rec, req)
	return rec
}

// AssertStatus asserts the HTTP status code using Krewire Test expectations.
func (c *Client) AssertStatus(rec *httptest.ResponseRecorder, want int) {
	c.t.Helper()
	krewtest.Expect(c.t, rec.Code).ToEqual(want)
}

// AssertContains asserts the response body contains substr using Krewire Test expectations.
func (c *Client) AssertContains(rec *httptest.ResponseRecorder, substr string) {
	c.t.Helper()
	krewtest.Expect(c.t, strings.Contains(rec.Body.String(), substr)).ToBeTrue()
}
