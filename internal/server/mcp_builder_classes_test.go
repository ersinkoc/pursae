package server

import (
	"context"
	"strings"
	"testing"
)

// Global classes through MCP (patch 0049): the catalog lists the site's classes, a build spec and
// an update op set cls, get_page shows it, the published page carries data-wb-cls and the class
// stylesheet, and a duplicate's item keys follow the new item ids.
func TestMCPWebBuilderClasses(t *testing.T) {
	ts, c, srv := testServerBuilderOff(t)
	installAndLogin(t, ts, c)
	_, call := mcpTestAgent(t, ts.URL, c, "Class agent", nil)
	if r := call("activate_plugin", map[string]any{"slug": "golementor"}); r["isError"] == true {
		t.Fatalf("activate builder: %s", mcpText(r))
	}
	if err := srv.settings.Set(context.Background(), map[string]any{wbClassesOption: `{"c_lead01":{"label":"Lead","v":[{"bp":"","st":"","p":{"letter-spacing":"0.02em"}}]}}`}); err != nil {
		t.Fatal(err)
	}
	cat := mcpStructured(t, "web_builder_catalog", call("web_builder_catalog", map[string]any{}))
	if cl := asList(cat["classes"]); len(cl) != 1 || cl[0].(map[string]any)["name"] != "Lead" {
		t.Fatalf("catalog classes: %v", cat["classes"])
	}
	page := mcpStructured(t, "web_builder_build_page", call("web_builder_build_page", map[string]any{
		"title": "Classes",
		"sections": []any{
			map[string]any{"kind": "hero", "content": map[string]any{"title": "Classy", "body": "Body."}, "cls": map[string]any{"body": []any{"c_lead01"}}},
			map[string]any{"kind": "features", "content": map[string]any{"title": "Cards"}, "items": []any{map[string]any{"title": "One", "text": "First."}}},
		},
	}))
	id := page["post_id"]
	got := mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	secs := got["sections"].([]any)
	hero := secs[0].(map[string]any)
	if cls, _ := hero["cls"].(map[string]any); cls == nil || len(asList(cls["body"])) != 1 {
		t.Fatalf("get_page cls: %v", hero)
	}
	featID := strAny(secs[1].(map[string]any)["id"])
	itemID := strAny(asList(secs[1].(map[string]any)["items"])[0].(map[string]any)["id"])
	edit := call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "update", "section_id": featID, "cls": map[string]any{"items." + itemID + ".title": []any{"c_lead01"}}},
		map[string]any{"op": "duplicate", "section_id": featID},
	}})
	if edit["isError"] == true {
		t.Fatalf("edit: %s", mcpText(edit))
	}
	res := mcpStructured(t, "web_builder_edit_page", edit)
	html := fetchPage(t, strAny(res["url"]))
	if n := strings.Count(html, `data-wb-cls="c_lead01"`); n != 3 {
		t.Errorf("data-wb-cls %d times, want 3 (hero body, card title, its duplicate)", n)
	}
	if !strings.Contains(html, `<style id="wb-classes">`) || !strings.Contains(html, "letter-spacing:0.02em !important") {
		t.Error("class stylesheet missing")
	}
	got = mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	dup := asList(got["sections"])[2].(map[string]any)
	dupItem := strAny(asList(dup["items"])[0].(map[string]any)["id"])
	if cls, _ := dup["cls"].(map[string]any); cls == nil || cls["items."+dupItem+".title"] == nil || dupItem == itemID {
		t.Errorf("duplicate cls: %v", dup["cls"])
	}
	// A bad class id is refused.
	bad := call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "update", "section_id": featID, "cls": map[string]any{"title": []any{"Not A Class"}}}}})
	if bad["isError"] != true {
		t.Errorf("bad class id accepted: %s", mcpText(bad))
	}
}
