package registry

import "testing"

func TestDefaultPackagesListsAll18GoModules(t *testing.T) {
	pkgs := DefaultPackages("pkg.krewire.com")
	goCount := 0
	for _, p := range pkgs {
		if p.Lang == "go" {
			goCount++
		}
	}
	if goCount != 18 {
		t.Fatalf("expected 18 public Go modules in catalog, got %d", goCount)
	}
}
