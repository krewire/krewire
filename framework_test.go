package krewire_test

import (
	"bytes"
	"context"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/krewire/krewire"
	"github.com/krewire/krewire/testkit"
	krewtest "github.com/krewire/test"
	"go.krewire.com/ui/node"
	"go.krewire.com/web/router"
)

type demoModule struct {
	registered bool
	booted     bool
	stopped    bool
}

func (m *demoModule) Name() string { return "demo-module" }
func (m *demoModule) Register(app *krewire.Application) error {
	m.registered = true
	app.Bind("greeting", "hello unified krewire")
	return nil
}
func (m *demoModule) Boot(_ context.Context, _ *krewire.Application) error {
	m.booted = true
	return nil
}
func (m *demoModule) Shutdown(_ context.Context) error {
	m.stopped = true
	return nil
}

func TestUnifiedCompositeFramework(t *testing.T) {
	testkit.Describe(t, "Krewire Production Framework", func(s *krewtest.Suite) {
		s.It("composes Libraries, Observability, Cache, TUI, UI, and Test without vendor lock-in", func(t *testing.T) {
			app := krewire.New(krewire.Config{
				Name:        "unified-app",
				Environment: "test",
				CORSOrigins: []string{"https://krewire.com"},
			})

			mod := &demoModule{}
			app.RegisterModule(mod)

			app.Route(func(r *router.Router) {
				r.Get("/ui", func(w http.ResponseWriter, req *http.Request, _ router.Params) {
					html, err := krewire.RenderNode(req.Context(), node.Badge(node.BadgeProps{Variant: "primary"}, node.Text("Krewire UI")))
					if err != nil {
						http.Error(w, err.Error(), http.StatusInternalServerError)
						return
					}
					w.Header().Set("Content-Type", "text/html; charset=utf-8")
					_, _ = w.Write([]byte(html))
				})
			})

			client := testkit.New(t, app)
			krewtest.Expect(t, mod.registered).ToBeTrue()
			krewtest.Expect(t, mod.booted).ToBeTrue()

			// 1. Liveness, Readiness, Metrics, Security Headers, and Request ID
			health := client.Get("/healthz")
			client.AssertStatus(health, http.StatusOK)
			client.AssertContains(health, `"status":"ok"`)
			krewtest.Expect(t, health.Header().Get("X-Content-Type-Options")).ToEqual("nosniff")
			krewtest.Expect(t, health.Header().Get("X-Request-Id") != "").ToBeTrue()

			ready := client.Get("/readyz")
			client.AssertStatus(ready, http.StatusOK)

			metrics := client.Get("/metrics")
			client.AssertStatus(metrics, http.StatusOK)
			client.AssertContains(metrics, "http_requests_total")

			// 2. Pluggable Cache Port
			err := app.Cache().SetString(context.Background(), "k", "v", time.Minute)
			krewtest.Expect(t, err == nil).ToBeTrue()
			got, err := app.Cache().GetString(context.Background(), "k")
			krewtest.Expect(t, err == nil).ToBeTrue()
			krewtest.Expect(t, got).ToEqual("v")

			// 3. UI rendering
			uiRes := client.Get("/ui")
			client.AssertStatus(uiRes, http.StatusOK)
			client.AssertContains(uiRes, "Krewire UI")

			// 4. TUI banner
			var tuiBuf bytes.Buffer
			app.Banner(&tuiBuf, "Composite runtime ready")
			krewtest.Expect(t, strings.Contains(tuiBuf.String(), "unified-app")).ToBeTrue()

			// 5. DI container & Module Shutdown
			val, ok := app.Resolve("greeting")
			krewtest.Expect(t, ok).ToBeTrue()
			krewtest.Expect(t, val.(string)).ToEqual("hello unified krewire")

			krewtest.Expect(t, app.Shutdown(context.Background()) == nil).ToBeTrue()
			krewtest.Expect(t, mod.stopped).ToBeTrue()
		})

		s.It("builds and mounts a .kiw site via MountSite and BuildSite", func(t *testing.T) {
			root := t.TempDir()
			_ = os.MkdirAll(filepath.Join(root, "layouts"), 0o755)
			_ = os.WriteFile(filepath.Join(root, "layouts", "Base.kiw"), []byte("<!doctype html><html><body>{{.Content}}</body></html>"), 0o644)
			_ = os.MkdirAll(filepath.Join(root, "pages"), 0o755)
			_ = os.WriteFile(filepath.Join(root, "pages", "index.kiw"), []byte("---\ntitle: Home\nlayout: Base\n---\n<h1>Hello Krewire</h1>\n"), 0o644)

			outDir := filepath.Join(root, ".krewire", "build")
			written, err := krewire.BuildSite(root, outDir)
			if err != nil {
				t.Fatalf("BuildSite: %v", err)
			}
			krewtest.Expect(t, len(written) > 0).ToBeTrue()

			app := krewire.New(krewire.Config{Name: "site-app", Environment: "test"})
			if _, err := app.MountSite(root); err != nil {
				t.Fatalf("MountSite: %v", err)
			}

			client := testkit.New(t, app)
			home := client.Get("/")
			client.AssertStatus(home, http.StatusOK)
			client.AssertContains(home, "Hello Krewire")
		})
	})
}
