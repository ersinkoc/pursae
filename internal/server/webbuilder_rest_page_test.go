package server

import (
	"encoding/json"
	"testing"
)

// wbPage keeps a page's valid layout, header and footer choice and drops unknown ones.
func TestWBPagePartsNormalized(t *testing.T) {
	ps, raw := wbPage(json.RawMessage(`{"title":"T","layout":"site","header":"42","footer":"none"}`))
	if ps.Layout != "site" || ps.Header != "42" || ps.Footer != "none" {
		t.Fatalf("kept: %+v", ps)
	}
	var obj map[string]any
	_ = json.Unmarshal(raw, &obj)
	if obj["header"] != "42" || obj["footer"] != "none" {
		t.Fatalf("kept raw: %s", raw)
	}
	ps, raw = wbPage(json.RawMessage(`{"title":"T","layout":"weird","header":"<x>","footer":7}`))
	if ps.Layout != "" || ps.Header != "" || ps.Footer != "" {
		t.Fatalf("dropped: %+v", ps)
	}
	obj = nil
	_ = json.Unmarshal(raw, &obj)
	for _, k := range []string{"layout", "header", "footer"} {
		if _, ok := obj[k]; ok {
			t.Errorf("%s kept in %s", k, raw)
		}
	}
}
