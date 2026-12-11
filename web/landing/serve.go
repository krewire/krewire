package landing

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"strings"

	"github.com/krewire/krewire/web/ssg"
)

// PageStore is the read path of page storage: published pages only. The
// write path, drafts and revisions are EditStore and Editor; implementations
// live outside web so web never imports orm or cloud.
type PageStore interface {
	// Page returns the published page of a tenant, or ErrNotFound.
	Page(ctx context.Context, tenant, slug string) (Page, error)
	// Published lists the slugs of a tenant's published pages.
	Published(ctx context.Context, tenant string) ([]string, error)
}

// ThemeProvider is optionally implemented by a PageStore to supply the store
// default theme (page width and font) of a tenant.
type ThemeProvider interface {
	Theme(ctx context.Context, tenant string) (Theme, error)
}

// HandlerOptions configures the SSR handler.
type HandlerOptions struct {
	Store PageStore
	// Tenant resolves the tenant of a request. Wire it to the tenant
	// resolver of krewire/krewire#842; nil serves the single tenant "".
	Tenant func(*http.Request) (string, error)
	// Viewer reports whether the visitor is logged in; nil treats every
	// visitor as anonymous.
	Viewer func(*http.Request) Viewer
	// Drafts and Preview enable signed draft previews: a request with a
	// valid ?preview= token renders the draft. Without them, or with an
	// invalid or expired token, drafts are 404 like any missing page.
	Drafts  DraftStore
	Preview *PreviewSigner
}

var slugRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,127}$`)

// IndexSlug is the slug served at "/".
const IndexSlug = "index"

// Handler serves stored pages: "/" renders the "index" page and "/<slug>"
// (or "/<slug>.html") the page with that slug. The response is byte-for-byte
// what Export writes for an anonymous visitor.
func (r *Renderer) Handler(o HandlerOptions) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		if req.Method != http.MethodGet && req.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
			return
		}
		slug := strings.TrimSuffix(strings.Trim(req.URL.Path, "/"), ".html")
		if slug == "" {
			slug = IndexSlug
		}
		if !slugRe.MatchString(slug) {
			http.NotFound(w, req)
			return
		}
		tenant := ""
		if o.Tenant != nil {
			t, err := o.Tenant(req)
			if err != nil {
				http.NotFound(w, req)
				return
			}
			tenant = t
		}
		viewer := Viewer{}
		if o.Viewer != nil {
			viewer = o.Viewer(req)
		}
		ctx := req.Context()
		var page Page
		var err error
		token := req.URL.Query().Get(PreviewParam)
		preview := token != ""
		if preview {
			if o.Drafts == nil || o.Preview == nil || o.Preview.Verify(token, tenant, slug) != nil {
				http.NotFound(w, req)
				return
			}
			page, err = o.Drafts.Draft(ctx, tenant, slug)
		} else {
			page, err = o.Store.Page(ctx, tenant, slug)
		}
		if errors.Is(err, ErrNotFound) {
			http.NotFound(w, req)
			return
		}
		if err != nil {
			http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
			return
		}
		body, err := r.Render(ctx, Request{Tenant: tenant, Viewer: viewer, Theme: storeTheme(ctx, o.Store, tenant)}, page)
		if err != nil {
			http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
			return
		}
		h := w.Header()
		h.Set("Content-Type", "text/html; charset=utf-8")
		h.Set("X-Content-Type-Options", "nosniff")
		if preview {
			h.Set("Cache-Control", "private, no-store")
			h.Set("X-Robots-Tag", "noindex, nofollow")
			h.Set("Referrer-Policy", "no-referrer") // the token is in the URL
		} else if loginDependent(page.Sections) {
			// The HTML differs per visitor: never share it between them.
			h.Set("Cache-Control", "private, no-store")
			h.Add("Vary", "Cookie")
		}
		if req.Method == http.MethodHead {
			return
		}
		_, _ = w.Write(body)
	})
}

// Export renders every published page of a tenant for an anonymous visitor
// and registers it on site as a static file ("index.html", "<slug>.html"),
// so ssg's Build writes it. It returns the registered file names.
func (r *Renderer) Export(ctx context.Context, store PageStore, tenant string, site *ssg.Site) ([]string, error) {
	slugs, err := store.Published(ctx, tenant)
	if err != nil {
		return nil, err
	}
	theme := storeTheme(ctx, store, tenant)
	var files []string
	for _, slug := range slugs {
		if !slugRe.MatchString(slug) {
			return nil, fmt.Errorf("landing: export: invalid slug %q", slug)
		}
		page, err := store.Page(ctx, tenant, slug)
		if err != nil {
			return nil, fmt.Errorf("landing: export %q: %w", slug, err)
		}
		body, err := r.Render(ctx, Request{Tenant: tenant, Theme: theme}, page)
		if err != nil {
			return nil, err
		}
		name := slug + ".html"
		site.Asset(name, string(body))
		files = append(files, name)
	}
	return files, nil
}

func storeTheme(ctx context.Context, store PageStore, tenant string) Theme {
	if tp, ok := store.(ThemeProvider); ok {
		if t, err := tp.Theme(ctx, tenant); err == nil {
			return t
		}
	}
	return Theme{}
}

func loginDependent(secs []Section) bool {
	for _, s := range secs {
		if s.Visibility.Login == "member" || s.Visibility.Login == "guest" || loginDependent(s.Children) {
			return true
		}
	}
	return false
}
