package server

import (
	"context"
	"net/http"
	"os"
	"testing"
)

// Importing a second library theme: its main menu takes the location, and the first theme's main
// menu stops adding new pages, so it does not grow with the second theme's pages.
func TestWBThemeImportMenusDoNotPileUp(t *testing.T) {
	srv, _, admin := wbrStart(t)
	srv.themeLibrary = os.DirFS(themeLibraryDir)
	ctx := context.Background()

	importTheme := func(slug string) {
		t.Helper()
		base := "/web-builder/v2/themes/" + slug
		code, v, _ := admin.do(http.MethodPost, base+"/import", map[string]any{"mode": "replace"}, nil)
		if code != http.StatusOK {
			t.Fatalf("import %s: %d %v", slug, code, v)
		}
		o := wbrObj(v)
		ids := func(key string) []int64 {
			var out []int64
			for _, x := range o[key].([]any) {
				out = append(out, int64(wbrObj(x)["id"].(float64)))
			}
			return out
		}
		tpl, pg := ids("templates"), ids("pages")
		doc, render := wbrFixture(t, "initial")
		for _, key := range []string{"templates", "pages"} {
			list := tpl
			if key == "pages" {
				list = pg
			}
			for i, x := range o[key].([]any) {
				rev := int(wbrObj(x)["rev"].(float64))
				page := map[string]any{"title": wbrObj(x)["title"], "slug": slug + "-" + itoa64(list[i]), "indexable": true}
				if code, v, _ := admin.do(http.MethodPost, wbrDocPath(list[i], "/publish"), wbrPublishBody(doc, render, rev, "publish", page), nil); code != http.StatusOK {
					t.Fatalf("publish %s %d: %d %v", slug, list[i], code, v)
				}
			}
		}
		if code, v, _ := admin.do(http.MethodPost, base+"/finish", map[string]any{"mode": "replace", "templates": tpl, "pages": pg}, nil); code != http.StatusOK {
			t.Fatalf("finish %s: %d %v", slug, code, v)
		}
	}
	menu := func(name string) (autoAdd bool, items int, primary bool) {
		t.Helper()
		all, err := srv.store.Menus(ctx)
		if err != nil {
			t.Fatal(err)
		}
		for _, m := range all {
			if m.Name == name {
				return m.AutoAdd, m.Count, m.HasLocation("primary")
			}
		}
		t.Fatalf("no menu %q in %v", name, all)
		return
	}

	importTheme("olive-and-ember")
	auto, before, primary := menu("Olive & Ember menu")
	if !auto || !primary || before == 0 {
		t.Fatalf("first theme's menu: autoAdd %v, %d items, primary %v", auto, before, primary)
	}
	importTheme("taskline")
	if _, _, primary := menu("Taskline menu"); !primary {
		t.Errorf("the second theme's menu is not the main menu")
	}
	auto, after, primary := menu("Olive & Ember menu")
	if auto || primary || after != before {
		t.Errorf("first theme's menu after the second import: autoAdd %v, %d items (was %d), primary %v", auto, after, before, primary)
	}
}
