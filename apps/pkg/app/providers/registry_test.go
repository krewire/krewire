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
	fwapp "pkg.krewire.com/go/app"
)

func TestNewApp_BootAndRoutes(t *testing.T) {
	t.Setenv("APP_KEY", "")

	staticDir := t.TempDir()
	if err := os.WriteFile(filepath.Join(staticDir, "index.html"), []byte("<h1>pkg-site</h1>"), 0o644); err != nil {
		t.Fatal(err)
	}

	cfg := pkgcfg.ServerConfig{
		Addr:      ":0",
		Domain:    "pkg.krewire.com",
		StaticDir: staticDir,
	}

	a := providers.NewApp(cfg)
	if a.Target() != fwapp.TargetService {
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
}
