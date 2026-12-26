package providers_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	"github.com/krewire/krewire/apps/pkg/app/providers"
	"pkg.krewire.com/go/app"
)

func TestNewApp_BootAndRoutes(t *testing.T) {
	t.Setenv("APP_KEY", "")

	staticDir := t.TempDir()
	if err := os.WriteFile(filepath.Join(staticDir, "index.html"), []byte("<h1>pkg-site</h1>"), 0o644); err != nil {
		t.Fatal(err)
	}
	uiDistDir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(uiDistDir, "dist"), 0o755); err != nil {
		t.Fatal(err)
	}
	_ = os.WriteFile(filepath.Join(uiDistDir, "package.json"), []byte(`{"name":"@krewire/ui","version":"0.2.0"}`), 0o644)
	_ = os.WriteFile(filepath.Join(uiDistDir, "dist", "krewire.css"), []byte(".btn{}"), 0o644)
	_ = os.WriteFile(filepath.Join(uiDistDir, "dist", "krewire.js"), []byte("console.log('ui');"), 0o644)

	cfg := pkgcfg.ServerConfig{
		Addr:      ":0",
		Domain:    "pkg.krewire.com",
		StaticDir: staticDir,
		UIDistDir: uiDistDir,
	}

	a := providers.NewApp(cfg)
	if a.Target() != app.TargetService {
		t.Fatalf("Target() = %q, want service", a.Target())
	}

	ctx := context.Background()
	if err := a.Boot(ctx); err != nil {
		t.Fatalf("Boot: %v", err)
	}
	t.Cleanup(func() {
		_ = a.Shutdown(context.Background())
	})

	if _, ok := a.Resolve("registry_config"); !ok {
		t.Fatal("expected registry_config bound in container")
	}
	if _, ok := a.Resolve("registry_server"); !ok {
		t.Fatal("expected registry_server bound in container")
	}

	cases := []struct {
		path string
		want string
	}{
		{"/healthz", `"status":"ok"`},
		{"/v1/index.json", "pkg.krewire.com/go/app"},
		{"/go/app?go-get=1", "go-import"},
		{"/ts/@krewire/ui", `"latest":"0.2.0"`},
		{"/ts/@krewire%2fui", `"integrity":"sha512-`},
		{"/npm/@krewire/ui", `"latest":"0.2.0"`},
		{"/npm/@krewire%2fui", `"integrity":"sha512-`},
		{"/rs/index/config.json", "pkg.krewire.com"},
		{"/php/packages.json", "krewire/php"},
		{"/py/simple/", "krewire"},
		{"/", "<h1>pkg-site</h1>"},
	}

	for _, tc := range cases {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, tc.path, nil)
		a.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Errorf("GET %s status = %d, want 200 (body=%q)", tc.path, rec.Code, rec.Body.String())
			continue
		}
		if !strings.Contains(rec.Body.String(), tc.want) {
			t.Errorf("GET %s body missing %q: %s", tc.path, tc.want, rec.Body.String())
		}
	}

	// Verify tarball download endpoints (/ts/ canonical + /npm/ alias)
	for _, p := range []string{"/ts/@krewire/ui/-/ui-0.2.0.tgz", "/npm/@krewire/ui/-/ui-0.2.0.tgz"} {
		tgzRec := httptest.NewRecorder()
		a.ServeHTTP(tgzRec, httptest.NewRequest(http.MethodGet, p, nil))
		if tgzRec.Code != http.StatusOK || tgzRec.Header().Get("Content-Type") != "application/gzip" || tgzRec.Body.Len() == 0 {
			t.Fatalf("GET %s failed: code=%d ct=%q len=%d", p, tgzRec.Code, tgzRec.Header().Get("Content-Type"), tgzRec.Body.Len())
		}
	}
}
