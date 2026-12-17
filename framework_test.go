package krewire_test

import (
	"bytes"
	"context"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/krewire/krewire"
	"github.com/krewire/krewire/testkit"
	krewtest "github.com/krewire/test"
	"go.krewire.com/ui/node"
	"go.krewire.com/web/router"
)

func TestUnifiedCompositeFramework(t *testing.T) {
	testkit.Describe(t, "Krewire Unified Framework", func(s *krewtest.Suite) {
		s.It("composes Libraries, TUI, UI, and Test without vendor lock-in", func(t *testing.T) {
			app := krewire.New(krewire.Config{
				Name:        "unified-app",
				Environment: "test",
			})

			app.Use(krewire.ProviderFunc{
				ProviderName: "demo",
				Fn: func(a *krewire.Application) error {
					a.Bind("greeting", "hello unified krewire")
					return nil
				},
			})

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

			// 1. Libraries + Router + Security Headers
			health := client.Get("/healthz")
			client.AssertStatus(health, http.StatusOK)
			client.AssertContains(health, `"status":"ok"`)
			krewtest.Expect(t, health.Header().Get("X-Content-Type-Options")).ToEqual("nosniff")

			// 2. UI rendering
			uiRes := client.Get("/ui")
			client.AssertStatus(uiRes, http.StatusOK)
			client.AssertContains(uiRes, "Krewire UI")

			// 3. TUI banner
			var tuiBuf bytes.Buffer
			app.Banner(&tuiBuf, "Composite runtime ready")
			krewtest.Expect(t, strings.Contains(tuiBuf.String(), "unified-app")).ToBeTrue()

			// 4. DI container
			val, ok := app.Resolve("greeting")
			krewtest.Expect(t, ok).ToBeTrue()
			krewtest.Expect(t, val.(string)).ToEqual("hello unified krewire")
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

	_ = context.Background()
}
