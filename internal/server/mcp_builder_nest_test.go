package server

import (
	"strings"
	"testing"
)

// Ready-made sections in container cells through MCP (patches 0045/0046): an agent nests an FAQ in a
// container's cell, updates its texts by id, sees it under items[].sub in get_page, and the published
// page shows it; removing it empties the cell.
func TestMCPWebBuilderNest(t *testing.T) {
	ts, c, _ := testServerBuilderOff(t)
	installAndLogin(t, ts, c)
	_, call := mcpTestAgent(t, ts.URL, c, "Nest agent", nil)
	if r := call("activate_plugin", map[string]any{"slug": "golementor"}); r["isError"] == true {
		t.Fatalf("activate builder: %s", mcpText(r))
	}
	page := mcpStructured(t, "web_builder_build_page", call("web_builder_build_page", map[string]any{
		"title":    "Nested",
		"sections": []any{map[string]any{"kind": "layout", "content": map[string]any{"type": "flex", "structure": "50-50"}}},
	}))
	id := page["post_id"]
	got := mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	outer := got["sections"].([]any)[0].(map[string]any)
	outerID := strAny(outer["id"])
	cells, _ := outer["items"].([]any)
	if len(cells) < 2 {
		t.Fatalf("container cells: %v", outer)
	}
	cellID := strAny(cells[1].(map[string]any)["id"])

	bad := call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "nest", "section_id": outerID, "item_id": cellID, "section": map[string]any{"kind": "nav"}},
	}})
	if bad["isError"] != true || !strings.Contains(mcpText(bad), "cannot go in a cell") {
		t.Fatalf("nav nested: %s", mcpText(bad))
	}

	edit := call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "nest", "section_id": outerID, "item_id": cellID, "section": map[string]any{"kind": "faq", "content": map[string]any{"title": "Nested questions"}}},
	}})
	if edit["isError"] == true {
		t.Fatalf("nest: %s", mcpText(edit))
	}
	got = mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	cell := got["sections"].([]any)[0].(map[string]any)["items"].([]any)[1].(map[string]any)
	sub, _ := cell["sub"].(map[string]any)
	if sub == nil || sub["kind"] != "faq" {
		t.Fatalf("cell after nest: %v", cell)
	}
	faqID := strAny(sub["id"])

	edit = call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{
		map[string]any{"op": "update", "section_id": faqID, "content": map[string]any{"title": "Questions in a cell"}},
	}})
	if edit["isError"] == true {
		t.Fatalf("update nested: %s", mcpText(edit))
	}
	html := fetchPage(t, strAny(mcpStructured(t, "web_builder_edit_page", edit)["url"]))
	if !strings.Contains(html, "Questions in a cell") || !strings.Contains(html, `id="`+faqID+`"`) {
		t.Fatalf("published page lacks the nested FAQ:\n%s", html)
	}

	edit = call("web_builder_edit_page", map[string]any{"post_id": id, "ops": []any{map[string]any{"op": "remove", "section_id": faqID}}})
	if edit["isError"] == true {
		t.Fatalf("remove nested: %s", mcpText(edit))
	}
	got = mcpStructured(t, "web_builder_get_page", call("web_builder_get_page", map[string]any{"post_id": id}))
	cell = got["sections"].([]any)[0].(map[string]any)["items"].([]any)[1].(map[string]any)
	if cell["sub"] != nil {
		t.Fatalf("cell after remove: %v", cell)
	}
}
