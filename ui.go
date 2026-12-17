package krewire

import (
	"context"
	"io/fs"
	"net/http"

	"go.krewire.com/ui/node"
	"go.krewire.com/web/router"
	"go.krewire.com/web/server/ssg"
)

// MountSite loads a .kiw site from root and mounts it as the application's UI fallback handler.
// Explicit routes (such as /healthz or API endpoints) take precedence over the mounted site.
func (a *Application) MountSite(root string) (*ssg.Site, error) {
	site, err := ssg.LoadFromDir(root)
	if err != nil {
		return nil, err
	}
	h := site.Handler()
	a.router.Fallback(func(w http.ResponseWriter, r *http.Request, _ router.Params) {
		h.ServeHTTP(w, r)
	})
	return site, nil
}

// ServeStaticDir mounts a plain directory of static assets under prefix without vendor lock-in.
func (a *Application) ServeStaticDir(prefix, dir string) *Application {
	a.router.Static(prefix, dir)
	return a
}

// ServeStaticFS mounts an fs.FS of static assets under prefix without vendor lock-in.
func (a *Application) ServeStaticFS(prefix string, fsys fs.FS) *Application {
	a.router.StaticFS(prefix, fsys)
	return a
}

// BuildSite compiles a .kiw site from root into static artifacts in outDir.
func BuildSite(root, outDir string) ([]string, error) {
	site, err := ssg.LoadFromDir(root)
	if err != nil {
		return nil, err
	}
	return site.Build(outDir)
}

// RenderNode renders a Krewire UI node tree into HTML.
func RenderNode(ctx context.Context, n node.Node) (string, error) {
	return node.RenderToString(ctx, n)
}
