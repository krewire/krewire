package registry

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha1"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"io"
	"os"
	"path/filepath"
	"testing"
)

func TestBuildNPMTarball(t *testing.T) {
	dir := t.TempDir()
	mustWrite := func(rel, content string) {
		t.Helper()
		p := filepath.Join(dir, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	mustWrite("package.json", `{"name":"@krewire/ui","version":"0.2.0"}`)
	mustWrite("dist/krewire.css", ".btn{display:inline-flex;}")
	mustWrite("dist/krewire.js", "console.log('krewire-ui');")
	mustWrite("README.md", "# Krewire UI")

	tb, err := BuildNPMTarball(dir)
	if err != nil {
		t.Fatalf("BuildNPMTarball: %v", err)
	}
	if tb.Name != "@krewire/ui" || tb.Version != "0.2.0" || tb.Filename != "ui-0.2.0.tgz" {
		t.Fatalf("unexpected tarball identity: %+v", tb)
	}

	s1 := sha1.Sum(tb.Bytes)
	if tb.Shasum != hex.EncodeToString(s1[:]) {
		t.Fatalf("shasum mismatch")
	}
	s512 := sha512.Sum512(tb.Bytes)
	if tb.Integrity != "sha512-"+base64.StdEncoding.EncodeToString(s512[:]) {
		t.Fatalf("integrity mismatch")
	}

	gr, err := gzip.NewReader(bytes.NewReader(tb.Bytes))
	if err != nil {
		t.Fatal(err)
	}
	defer gr.Close()
	tr := tar.NewReader(gr)
	seen := map[string]bool{}
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			t.Fatal(err)
		}
		seen[hdr.Name] = true
	}
	for _, want := range []string{"package/package.json", "package/dist/krewire.css", "package/dist/krewire.js", "package/README.md"} {
		if !seen[want] {
			t.Errorf("missing %s in tarball (got %v)", want, seen)
		}
	}
}
