package krewire

import (
	"io"
	"os"

	"go.krewire.com/tui/core/prompt"
	"go.krewire.com/tui/term"
)

// Terminal returns a terminal capability detector for stdout.
func (a *Application) Terminal() *term.Terminal {
	return term.NewTerminalFor(os.Stdout)
}

// Prompt returns a Krewire TUI prompt.IO wired to the provided reader/writer.
func (a *Application) Prompt(in io.Reader, out io.Writer) *prompt.IO {
	if in == nil {
		in = os.Stdin
	}
	if out == nil {
		out = os.Stdout
	}
	return &prompt.IO{
		In:   in,
		Out:  out,
		Term: term.NewTerminalFor(os.Stdout),
	}
}

// Banner prints a concise Krewire TUI startup banner for the application.
func (a *Application) Banner(out io.Writer, subtitle string) {
	p := a.Prompt(nil, out)
	p.Intro(a.cfg.Name)
	if subtitle != "" {
		p.Note(subtitle, a.cfg.Environment+" · "+a.cfg.Addr)
	}
}
