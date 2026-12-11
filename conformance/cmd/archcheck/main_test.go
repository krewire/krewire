package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/krewire/krewire/conformance/archcheck"
)

func root(t *testing.T) string {
	t.Helper()
	r, err := filepath.Abs("../../..")
	if err != nil {
		t.Fatal(err)
	}
	return r
}

// TestExitCodes pins the CI contract: 0 clean, 1 violations, 2 errors.
func TestExitCodes(t *testing.T) {
	r := root(t)
	var out, errb bytes.Buffer
	if code := run([]string{"-root", r, "-format", "json"}, &out, &errb); code != archcheck.ExitClean {
		t.Fatalf("clean repo: exit %d\n%s%s", code, out.String(), errb.String())
	}
	var rep archcheck.Report
	if err := json.Unmarshal(out.Bytes(), &rep); err != nil || rep.Schema != archcheck.ReportSchema {
		t.Fatalf("json report: %v %q", err, rep.Schema)
	}

	// Plant a violation by dropping the exception that covers an existing edge.
	var c map[string]any
	data, _ := os.ReadFile(filepath.Join(r, archcheck.DefaultContractPath))
	_ = json.Unmarshal(data, &c)
	c["exceptions"] = c["exceptions"].([]any)[1:]
	mod, _ := json.Marshal(c)
	planted := filepath.Join(t.TempDir(), "contract.json")
	_ = os.WriteFile(planted, mod, 0o644)
	out.Reset()
	if code := run([]string{"-root", r, "-contract", planted}, &out, &errb); code != archcheck.ExitViolation ||
		!strings.Contains(out.String(), "ARCH-P001 [error]") || !strings.Contains(out.String(), "fix:") {
		t.Fatalf("planted violation: exit %d\n%s", code, out.String())
	}

	for _, args := range [][]string{{"-root", r, "-format", "xml"}, {"-root", r, "-contract", "/nonexistent"}, {"-bogus"}} {
		if code := run(args, &out, &errb); code != archcheck.ExitError {
			t.Errorf("%v: exit %d, want %d", args, code, archcheck.ExitError)
		}
	}
}
