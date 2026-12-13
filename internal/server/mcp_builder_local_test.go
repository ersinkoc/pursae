package server

import (
	"regexp"
	"strings"
	"testing"
)

// Local styles on builder sections (patch 0043) through MCP: an agent sets a heading's per-device and
// hover styles with web_builder_edit_page, the server renderer publishes them against data-wb-el, and
// a duplicated section's item keys follow its new item ids.
func TestMCPWebBuilderLocalStyles(t *testing.T) {
	ts, c, _ := testServerBuilderOff(t)
	installAndLogin(t, ts, c)
	_, call := mcpTestAgent(t, ts.URL, c, "Style agent", nil)
	if r := call("activate_plugin", map[string]any{"slug": "golementor"}); r["isError"] == true {
		t.Fatalf("activate builder: %s", mcpText(r))
	}
	page := mcpStructured(t, "web_builder_build_page", call("web_builder_build_page", map[string]any{
		"title": "Local styles",
		"sections": []any{
			map[string]any{"kind": "hero", "content": map[string]any{"title": "Styled per device", "body": "Body."},
				"local": map[string]any{"body": map[string]any{"v": []any{map[string]any{"bp": "tablet", "st": "", "p": map[string]any{"max-width": "42ch"}}}}}},
			map[string]any{"kind": "features", "content": map[string]any{"title": "Cards"}, "items": []any{map[string]any{"title": "One", "text": "First."}}},
		},
	}))
	id := page["post_id"]
	got := mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	secs := got["sections"].([]any)
	heroID := strAny(secs[0].(map[string]any)["id"])
	featID := strAny(secs[1].(map[string]any)["id"])
	items, _ := secs[1].(map[string]any)["items"].([]any)
	if len(items) != 1 {
		t.Fatalf("features items: %v", secs[1])
	}
	itemID := strAny(items[0].(map[string]any)["id"])

	edit := call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "update", "section_id": heroID, "local": map[string]any{"title": map[string]any{"v": []any{
			map[string]any{"bp": "", "st": "", "p": map[string]any{"letter-spacing": "-0.03em"}},
			map[string]any{"bp": "mobile", "st": "", "p": map[string]any{"font-size": "30px"}},
			map[string]any{"bp": "", "st": "hover", "p": map[string]any{"color": "#2f4bd8"}},
		}}}},
		map[string]any{"op": "update", "section_id": featID, "local": map[string]any{"items." + itemID + ".title": map[string]any{"v": []any{
			map[string]any{"bp": "", "st": "", "p": map[string]any{"text-transform": "uppercase"}},
		}}}},
		map[string]any{"op": "duplicate", "section_id": featID},
	}})
	if edit["isError"] == true {
		t.Fatalf("edit: %s", mcpText(edit))
	}
	res := mcpStructured(t, "web_builder_edit_page", edit)
	html := fetchPage(t, strAny(res["url"]))
	css := html
	for _, m := range regexp.MustCompile(`<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"`).FindAllStringSubmatch(html, -1) {
		if strings.Contains(m[1], "/web-builder/") || strings.HasPrefix(m[1], ts.URL) || strings.HasPrefix(m[1], "/") {
			u := m[1]
			if strings.HasPrefix(u, "/") {
				u = ts.URL + u
			}
			css += fetchPage(t, strings.ReplaceAll(u, "&amp;", "&"))
		}
	}
	for _, want := range []string{
		`data-wb-el="` + heroID + `:title"`,
		// The published stylesheet is the sanitizer's serialization (declarations end with ;).
		`[data-wb-el="` + heroID + `:title"]:not(#_):not(#_){letter-spacing:-0.03em !important;}`,
		`[data-wb-el="` + heroID + `:title"]:not(#_):not(#_):hover{color:#2f4bd8 !important;}`,
		`@container (max-width:1023px){[data-wb-el="` + heroID + `:body"]:not(#_):not(#_){max-width:42ch !important;}`,
		`@container (max-width:639px){[data-wb-el="` + heroID + `:title"]:not(#_):not(#_){font-size:30px !important;}`,
		`[data-wb-el="` + featID + `:items.` + itemID + `.title"]:not(#_):not(#_){text-transform:uppercase !important;}`,
	} {
		if !strings.Contains(css, want) {
			t.Errorf("published page lacks %s", want)
		}
	}

	// The duplicate has new item ids; its local key names its own item.
	after := mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	dup := after["sections"].([]any)[2].(map[string]any)
	dupItem := strAny(dup["items"].([]any)[0].(map[string]any)["id"])
	local, _ := dup["local"].(map[string]any)
	if dupItem == itemID || local["items."+dupItem+".title"] == nil || local["items."+itemID+".title"] != nil {
		t.Errorf("duplicate local %v (item %s)", local, dupItem)
	}
}
