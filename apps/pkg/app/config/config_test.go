package config

import "testing"

func TestDefaultsAndEnvOverride(t *testing.T) {
	t.Setenv("KREWIRE_PKG_ADDR", ":9999")
	cfg, err := FromEnv()
	if err != nil {
		t.Fatalf("FromEnv: %v", err)
	}
	if cfg.Addr != ":9999" {
		t.Fatalf("Addr = %q, want :9999", cfg.Addr)
	}
	if cfg.Domain != "pkg.krewire.com" || cfg.StaticDir != "/srv/pkg-site" || cfg.Environment != "production" || len(cfg.TrustedProxies) == 0 {
		t.Fatalf("unexpected defaults: %+v", cfg)
	}
}
