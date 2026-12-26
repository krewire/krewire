// Package providers composes the krewire-pkg registry runtime on top of
// pkg.krewire.com/go/app using TargetService, AppProvider, Container bindings,
// and DefaultHTTPRunner.
package providers

import (
	"context"
	"net/http"
	"os"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	pkgreg "github.com/krewire/krewire/apps/pkg/app/modules/registry"
	kapp "pkg.krewire.com/go/app"
	"pkg.krewire.com/go/web"
	"pkg.krewire.com/go/web/registry"
	"pkg.krewire.com/go/web/router"
)

var defaultTrustedProxies = []string{
	"127.0.0.1/32",
	"::1/128",
	"10.0.0.0/8",
	"172.16.0.0/12",
	"192.168.0.0/16",
}

// NewApp assembles the krewire-pkg HTTP registry application using
// pkg.krewire.com/go/app with TargetService and DefaultHTTPRunner so the
// read-only public registry runs without requiring session APP_KEY secrets.
func NewApp(cfg pkgcfg.ServerConfig) *kapp.Application {
	app := kapp.New(kapp.Config{
		Name:              "krewire-pkg",
		Target:            string(kapp.TargetService),
		Environment:       os.Getenv("APP_ENV"),
		Addr:              cfg.Addr,
		DisableCSRF:       true,
		DisableErrorFiles: true,
		TrustedProxies:    defaultTrustedProxies,
	})

	var regHandler *registry.Server
	fileServer := http.FileServer(http.Dir(cfg.StaticDir))

	app.Use(kapp.AppProvider{
		ProviderName: "krewire-pkg",
		Middlewares: []router.Middleware{
			web.Compress(),
		},
		Hooks: []kapp.Hook{
			{
				OnStart: func(_ context.Context) error {
					app.Logger().Info("starting krewire-pkg registry", "addr", cfg.Addr, "domain", cfg.Domain, "static_dir", cfg.StaticDir)
					return nil
				},
				OnStop: func(_ context.Context) error {
					app.Logger().Info("stopping krewire-pkg registry")
					return nil
				},
			},
		},
		OnRegister: func(app *kapp.Application) error {
			regHandler = registry.NewServer(registry.Config{
				Domain:   cfg.Domain,
				Packages: pkgreg.DefaultPackages(cfg.Domain),
			})
			app.Bind("registry_config", cfg)
			app.Bind("registry_server", regHandler)
			return nil
		},
		Routes: []func(r *router.Router){
			func(r *router.Router) {
				regRoute := func(w http.ResponseWriter, req *http.Request, _ router.Params) {
					regHandler.ServeHTTP(w, req)
				}
				r.GET("/v1/index.json").Name("pkg.index").Handle(regRoute)
				r.GET("/go/{path...}").Name("pkg.go").Handle(regRoute)
				r.GET("/npm/{path...}").Name("pkg.npm").Handle(regRoute)
				r.GET("/rs/index/config.json").Name("pkg.rs.config").Handle(regRoute)
				r.GET("/php/packages.json").Name("pkg.php.packages").Handle(regRoute)
				r.GET("/py/simple/{path...?}").Name("pkg.py.simple").Handle(regRoute)
				r.Fallback(func(w http.ResponseWriter, req *http.Request, _ router.Params) {
					fileServer.ServeHTTP(w, req)
				})
			},
		},
	})

	app.UseRunner(app.DefaultHTTPRunner())
	return app
}
