package krewire

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"go.krewire.com/web/router"
)

func TestFrameworkCompositeLifecycleAndRouting(t *testing.T) {
	stopped := false
	app := New(Config{
		Name:        "billing-api",
		Environment: "test",
	}).Use(ProviderFunc{
		ProviderName: "greeter",
		Fn: func(a *Application) error {
			a.Bind("greeting", "hello from krewire framework")
			return nil
		},
	}).Route(func(r *router.Router) {
		r.Get("/hello", func(w http.ResponseWriter, _ *http.Request, _ router.Params) {
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("ok"))
		})
	}).OnStop(func(_ context.Context) error {
		stopped = true
		return nil
	})

	if err := app.Boot(context.Background()); err != nil {
		t.Fatalf("Boot failed: %v", err)
	}
	val, ok := app.Resolve("greeting")
	if !ok || val != "hello from krewire framework" {
		t.Fatalf("Resolve(greeting) = (%v, %v)", val, ok)
	}

	// Healthcheck convention
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	app.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "billing-api") {
		t.Fatalf("healthz = %d %s", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("X-Frame-Options") == "" {
		t.Fatal("expected default security headers middleware")
	}

	// Custom route
	rec2 := httptest.NewRecorder()
	app.ServeHTTP(rec2, httptest.NewRequest(http.MethodGet, "/hello", nil))
	if rec2.Code != http.StatusOK || rec2.Body.String() != "ok" {
		t.Fatalf("/hello = %d %s", rec2.Code, rec2.Body.String())
	}

	if err := app.Shutdown(context.Background()); err != nil || !stopped {
		t.Fatalf("Shutdown = %v, stopped = %v", err, stopped)
	}
}
