package registry

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha1"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// NPMTarball holds a prebuilt in-memory npm package tarball and its checksums.
type NPMTarball struct {
	Name      string
	Version   string
	Filename  string
	Bytes     []byte
	Shasum    string
	Integrity string
}

type npmManifest struct {
	Name    string `json:"name"`
	Version string `json:"version"`
}

// BuildNPMTarball packages dir (containing package.json and dist/) into an
// npm-compatible .tgz archive rooted at "package/", returning its SHA-1 shasum
// and SHA-512 SRI integrity digest.
func BuildNPMTarball(dir string) (*NPMTarball, error) {
	pkgJSONPath := filepath.Join(dir, "package.json")
	pkgJSON, err := os.ReadFile(pkgJSONPath)
	if err != nil {
		return nil, fmt.Errorf("read package.json: %w", err)
	}
	var meta npmManifest
	if err := json.Unmarshal(pkgJSON, &meta); err != nil {
		return nil, fmt.Errorf("parse package.json: %w", err)
	}
	if meta.Name == "" || meta.Version == "" {
		return nil, fmt.Errorf("package.json missing name or version")
	}

	shortName := meta.Name
	if idx := strings.LastIndex(shortName, "/"); idx >= 0 {
		shortName = shortName[idx+1:]
	}
	filename := fmt.Sprintf("%s-%s.tgz", shortName, meta.Version)

	entries := []string{"package.json", "README.md", "LICENSE", "dist/krewire.css", "dist/krewire.js"}
	var buf bytes.Buffer
	gw := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gw)

	for _, rel := range entries {
		full := filepath.Join(dir, filepath.FromSlash(rel))
		data, rerr := os.ReadFile(full)
		if rerr != nil {
			if rel == "README.md" || rel == "LICENSE" {
				continue
			}
			_ = tw.Close()
			_ = gw.Close()
			return nil, fmt.Errorf("read %s: %w", rel, rerr)
		}
		hdr := &tar.Header{
			Name: "package/" + rel,
			Mode: 0o644,
			Size: int64(len(data)),
		}
		if err := tw.WriteHeader(hdr); err != nil {
			_ = tw.Close()
			_ = gw.Close()
			return nil, err
		}
		if _, err := tw.Write(data); err != nil {
			_ = tw.Close()
			_ = gw.Close()
			return nil, err
		}
	}

	if err := tw.Close(); err != nil {
		_ = gw.Close()
		return nil, err
	}
	if err := gw.Close(); err != nil {
		return nil, err
	}

	raw := buf.Bytes()
	sum1 := sha1.Sum(raw)
	sum512 := sha512.Sum512(raw)
	return &NPMTarball{
		Name:      meta.Name,
		Version:   meta.Version,
		Filename:  filename,
		Bytes:     raw,
		Shasum:    hex.EncodeToString(sum1[:]),
		Integrity: "sha512-" + base64.StdEncoding.EncodeToString(sum512[:]),
	}, nil
}
