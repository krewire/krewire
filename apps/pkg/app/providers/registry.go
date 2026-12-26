// Package providers composes the krewire-pkg registry runtime on top of
// pkg.krewire.com/go/app using TargetService, AppProvider, Container bindings,
// and DefaultHTTPRunner.
package providers

import (
	"context"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	pkgcfg "github.com/krewire/krewire/apps/pkg/app/config"
	pkgreg "github.com/krewire/krewire/apps/pkg/app/modules/registry"
	"pkg.krewire.com/go/app"
	"pkg.krewire.com/go/web"
	"pkg.krewire.com/go/web/registry"
	"pkg.krewire.com/go/web/router"
)

// NewApp assembles the krewire-pkg HTTP registry application using
// pkg.krewire.com/go/app with TargetService and DefaultHTTPRunner so the
// read-only public registry runs without requiring session APP_KEY secrets.
func NewApp(cfg pkgcfg.ServerConfig) *app.Application {
	a := app.New(app.Config{
		Name:              "krewire-pkg",
		Target:            string(app.TargetService),
		Environment:       cfg.Environment,
		Addr:              cfg.Addr,
		DisableCSRF:       true,
		DisableErrorFiles: true,
		TrustedProxies:    cfg.TrustedProxies,
	})

	var regHandler *registry.Server
	var uiTarball *pkgreg.NPMTarball
	fileServer := http.FileServer(http.Dir(cfg.StaticDir))

	a.Use(app.AppProvider{
		ProviderName: "krewire-pkg",
		Middlewares: []router.Middleware{
			web.Compress(),
		},
		Hooks: []app.Hook{
			{
				OnStart: func(_ context.Context) error {
					a.Logger().Info("starting krewire-pkg registry", "addr", cfg.Addr, "domain", cfg.Domain, "static_dir", cfg.StaticDir)
					return nil
				},
				OnStop: func(_ context.Context) error {
					a.Logger().Info("stopping krewire-pkg registry")
					return nil
				},
			},
		},
		OnRegister: func(a *app.Application) error {
			pkgs := pkgreg.DefaultPackages(cfg.Domain)
			if strings.TrimSpace(cfg.UIDistDir) != "" {
				if tb, err := pkgreg.BuildNPMTarball(cfg.UIDistDir); err == nil {
					uiTarball = tb
					for i := range pkgs {
						if pkgs[i].Lang == "npm" && pkgs[i].Name == tb.Name {
							pkgs[i].Version = tb.Version
							pkgs[i].TarballURL = "https://" + cfg.Domain + "/ts/" + tb.Name + "/-/" + tb.Filename
							pkgs[i].Shasum = tb.Shasum
							pkgs[i].Integrity = tb.Integrity
							break
						}
					}
					a.Logger().Info("packaged @krewire/ui npm tarball", "version", tb.Version, "bytes", len(tb.Bytes))
				} else {
					a.Logger().Warn("ui npm tarball unavailable", "dir", cfg.UIDistDir, "err", err)
				}
			}
			regHandler = registry.NewServer(registry.Config{
				Domain:   cfg.Domain,
				Packages: pkgs,
			})
			a.Bind("registry_config", cfg)
			a.Bind("registry_server", regHandler)
			return nil
		},
		Routes: []func(r *router.Router){
			func(r *router.Router) {
				regRoute := func(w http.ResponseWriter, req *http.Request, _ router.Params) {
					if uiTarball != nil && serveTarballIfMatch(w, req, uiTarball) {
						return
					}
					regHandler.ServeHTTP(w, req)
				}
				r.GET("/v1/index.json").Name("pkg.index").Handle(regRoute)
				r.GET("/go/{path...}").Name("pkg.go").Handle(regRoute)
				r.GET("/ts/{path...}").Name("pkg.ts").Handle(regRoute)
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

	a.UseRunner(a.DefaultHTTPRunner())
	return a
}

func serveTarballIfMatch(w http.ResponseWriter, req *http.Request, tb *pkgreg.NPMTarball) bool {
	rawPath := req.URL.EscapedPath()
	if rawPath == "" {
		rawPath = req.URL.Path
	}
	var trimmed string
	switch {
	case strings.HasPrefix(rawPath, "/ts/"):
		trimmed = strings.TrimPrefix(rawPath, "/ts/")
	case strings.HasPrefix(rawPath, "/npm/"):
		trimmed = strings.TrimPrefix(rawPath, "/npm/")
	default:
		return false
	}
	unescaped, err := url.PathUnescape(trimmed)
	if err != nil {
		return false
	}
	want := tb.Name + "/-/" + tb.Filename
	if unescaped != want {
		return false
	}
	w.Header().Set("Content-Type", "application/gzip")
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.Header().Set("Content-Length", strconv.Itoa(len(tb.Bytes)))
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(tb.Bytes)
	return true
}
