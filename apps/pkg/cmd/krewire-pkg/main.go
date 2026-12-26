// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503)
// alongside the static package registry frontend built from views/.
package main

import (
	"context"
	"log/slog"
	"os"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	"github.com/krewire/krewire/apps/pkg/app/providers"
)

func main() {
	cfg, err := pkgcfg.FromEnv()
	if err != nil {
		slog.Error("krewire-pkg config load failed", "err", err)
		os.Exit(1)
	}

	a := providers.NewApp(cfg)
	if err := a.Run(context.Background()); err != nil {
		os.Exit(1)
	}
}
