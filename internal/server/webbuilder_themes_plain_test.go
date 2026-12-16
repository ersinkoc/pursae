package server

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// The classic library themes carry no Web Builder pages (retired 2026-12): a web-builder folder holds
// parts.json and belongs to a theme that declares it. An older package that still names its
// web_builder_site folder is a plain theme.
func TestLibraryThemesWithoutBuilderSites(t *testing.T) {
	dirs, err := filepath.Glob(filepath.Join("..", "..", "library", "themes", "*", "theme.json"))
	if err != nil || len(dirs) == 0 {
		t.Fatalf("no library themes: %v", err)
	}
	withParts := 0
	for _, f := range dirs {
		b, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		dir := filepath.Dir(f)
		if strings.Contains(string(b), "web_builder_site") {
			t.Errorf("%s still declares web_builder_site", dir)
		}
		_, statErr := os.Stat(filepath.Join(dir, "web-builder"))
		if has, declared := statErr == nil, strings.Contains(string(b), `"web_builder"`); has != declared {
			t.Errorf("%s: web-builder folder %v, declared %v", dir, has, declared)
		} else if has {
			withParts++
		}
	}
	if withParts == 0 {
		t.Error("no theme with parts")
	}
	m, err := parseThemeManifest([]byte(`{"slug":"old-one","name":"Old One","version":"1.1.0","web_builder_site":"web-builder/site"}`))
	if err != nil || m.WebBuilder != "" {
		t.Errorf("an older package: %+v %v", m, err)
	}
}
