// Command krewire-pkg runs the unified Krewire polyglot package registry server
// for pkg.krewire.com/<lang>/ (Go vanity, npm, Cargo sparse, Composer, PEP 503)
// alongside the static package registry frontend built from pkg-site/.
package main

import (
	"log/slog"
	"net/http"
	"os"
	"time"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	pkgreg "github.com/krewire/krewire/apps/pkg/app/modules/registry"
	"pkg.krewire.com/go/web"
	"pkg.krewire.com/go/web/registry"
)

func main() {
	cfg, err := pkgcfg.FromEnv()
	if err != nil {
		slog.Error("krewire-pkg config load failed", "err", err)
		os.Exit(1)
	}

	regHandler := registry.NewServer(registry.Config{
		Domain:   cfg.Domain,
		Packages: pkgreg.DefaultPackages(cfg.Domain),
	})
	fileServer := http.FileServer(http.Dir(cfg.StaticDir))

	r := web.NewRouter()
	r.Use(web.TrustProxies("127.0.0.1/32", "::1/128", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"), web.RequestID(), web.SecurityHeaders(), web.Compress())

	regRoute := func(w http.ResponseWriter, req *http.Request, _ web.Params) {
		regHandler.ServeHTTP(w, req)
	}
	r.GET("/healthz").Name("pkg.healthz").Handle(regRoute)
	r.GET("/v1/index.json").Name("pkg.index").Handle(regRoute)
	r.GET("/go/{path...}").Name("pkg.go").Handle(regRoute)
	r.GET("/npm/{path...}").Name("pkg.npm").Handle(regRoute)
	r.GET("/rs/index/config.json").Name("pkg.rs.config").Handle(regRoute)
	r.GET("/php/packages.json").Name("pkg.php.packages").Handle(regRoute)
	r.GET("/py/simple/{path...?}").Name("pkg.py.simple").Handle(regRoute)
	r.Fallback(func(w http.ResponseWriter, req *http.Request, _ web.Params) {
		fileServer.ServeHTTP(w, req)
	})

	httpSrv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	slog.Info("starting krewire-pkg registry", "addr", cfg.Addr, "domain", cfg.Domain, "static_dir", cfg.StaticDir)
	if err := httpSrv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("krewire-pkg stopped", "err", err)
		os.Exit(1)
	}
}
