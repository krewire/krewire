---
title: "Prompts & Feedback"
description: "Terminal status messages (Info, Warning, Success, Error), banners, interactive prompts (Confirm, Text, Password, Select, MultiSelect), Spinner, and Progress."
date: "2026-12-27"
---

# Prompts & Feedback

Import path: `github.com/krewire/ui/tui/core/prompt`

Create a `prompt.IO` instance to write status feedback, banners, and interactive prompts. Set `Plain: true` when rendering under `--plain` mode or piped output.

```go
p := &prompt.IO{
	In:    os.Stdin,
	Out:   os.Stdout,
	Plain: mode == tui.ModePlain,
}
```

---

## Live Output Preview

```text
 ╭─────────────────╮
 │ ◈ Krewire Setup │
 ╰─────────────────╯
 ╭─ Next Steps
 │ Ensure your environment variables are configured.
 ╰─
 ── Verification ───────────────────────────────────────
 ◈ Loading configuration...
 ▲ Cache directory is empty; rebuilding.
 ✓ Build completed in 1.4s.
 ✖ Missing required flag: --env
 ▸ database [CONNECTED]
 ▸ Project name (default: my-service): my-app
 ▸ Apply pending migrations? (Y/n): y
 ◈ Target environment
  ● 1) Development
  ○ 2) Staging
  ○ 3) Production
   Select [1-3]: 1
 ◈ Uploading bundle [━━━━━━━━━━━━━━━━────────]  70%
 ◌ Compiling assets...
 ✔ Compiling assets

 ✦ Setup complete.
```

---

## Status & Feedback Helpers

| Method | Signature | Description |
| --- | --- | --- |
| `Info` | `p.Info(message string)` | Prints an informational line (`◈`). |
| `Warning` | `p.Warning(message string)` | Prints a warning line (`▲`). |
| `Warn` | `p.Warn(message string)` | Concise alias for `Warning`. |
| `Success` | `p.Success(message string)` | Prints a success line (`✓`). |
| `Error` | `p.Error(message string)` | Prints an error line (`✖`). |
| `StatusBadge` | `p.StatusBadge(label, status string)` | Prints a compact `▸ label [status]` line. |

```go
p.Info("Loading configuration...")
p.Warning("Cache directory is empty; rebuilding.")
p.Success("Build completed in 1.4s.")
p.Error("Missing required flag: --env")
p.StatusBadge("database", "CONNECTED")
```

---

## Banners & Section Dividers

| Method | Signature | Description |
| --- | --- | --- |
| `Intro` | `p.Intro(title string)` | Prints a framed header banner. |
| `Outro` | `p.Outro(message string)` | Prints a completion footer line (`✦`). |
| `Note` | `p.Note(message string, title ...string)` | Prints a framed multi-line note block with an optional title. |
| `Divider` | `p.Divider(label string)` | Prints a horizontal rule scaled to terminal width. |

```go
p.Intro("Krewire Setup")
p.Note("Ensure your environment variables are configured.", "Next Steps")
p.Divider("Verification")
p.Outro("Setup complete.")
```

---

## Interactive Prompts

### `Text` and `Password`

```go
name, err := p.Text(prompt.TextOptions{
	Label:       "Project name",
	Placeholder: "my-service",
	Default:     "my-service",
	Required:    true,
	Validate: func(s string) error {
		if len(s) < 3 {
			return fmt.Errorf("must be at least 3 characters")
		}
		return nil
	},
})

token, err := p.Password(prompt.TextOptions{
	Label:    "API token",
	Required: true,
})
```

### `Confirm`

```go
proceed, err := p.Confirm("Apply pending migrations?", true)
```

Accepts `y`/`yes`, `n`/`no`, or Enter to accept the default boolean value.

### `Select` and `MultiSelect`

```go
options := []prompt.Option{
	{Value: "dev", Label: "Development"},
	{Value: "staging", Label: "Staging"},
	{Value: "prod", Label: "Production"},
}

env, err := p.Select("Target environment", options, "dev")
selected, err := p.MultiSelect("Enabled modules", options, []string{"dev"})
```

Users may answer with 1-based indices, option values, or labels (comma-separated for `MultiSelect`).

---

## Progress & Spinner

```go
p.Progress("Uploading bundle", 7, 10, 24)

err := p.Spinner("Compiling assets", func() error {
	return buildAssets()
})
```

`Spinner` prints a start marker (`◌`), runs `fn`, and prints either `✔` on success or `Error(...)` on failure while returning the error.
