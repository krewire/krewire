package landing

import "context"

// SettingsTab groups the page fields an editor shows together. The tabs
// follow the editor layout: Content, Design, SEO, Global and History.
type SettingsTab struct {
	Name string `json:"name"`
	// Fields are the top-level page JSON fields the tab edits. History
	// edits none: it lists and restores revisions.
	Fields []string `json:"fields"`
}

// SettingsTabs is the page settings layout. Together the fields of all tabs
// are the update allow-list (UpdatableFields).
var SettingsTabs = []SettingsTab{
	{Name: "content", Fields: []string{"title", "description", "lang", "sections"}},
	{Name: "design", Fields: []string{"theme"}},
	{Name: "seo", Fields: []string{"seo"}},
	{Name: "global", Fields: []string{"global"}},
	{Name: "history", Fields: nil},
}

// UpdatableFields returns the page fields Update accepts. Everything else in
// a patch (schemaVersion, slug, publish state, revision numbers, unknown
// keys) is ignored, which protects against mass assignment.
func UpdatableFields() []string {
	var out []string
	for _, t := range SettingsTabs {
		out = append(out, t.Fields...)
	}
	return out
}

// StoreSettings are the store-level defaults of a tenant. Pages inherit
// them where their own settings are empty.
type StoreSettings struct {
	// Theme is the default page width and font fed to the renderer.
	Theme Theme `json:"theme,omitzero"`
	// AgentsMayPublish lets edits by AI agents be published without a
	// human. It is off by default: agent edits stay drafts.
	AgentsMayPublish bool `json:"agentsMayPublish,omitempty"`
}

// SettingsSource supplies the store settings of a tenant.
type SettingsSource interface {
	StoreSettings(ctx context.Context, tenant string) (StoreSettings, error)
}
