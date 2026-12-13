package webbuilder

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

var testClasses = LocalStyles{
	"c_btn01": {Label: "Button", V: []LocalVariant{{BP: "", St: "", P: map[string]string{"border-radius": "99px"}}, {BP: "", St: "hover", P: map[string]string{"color": "red"}}}},
	"c_big01": {Label: "Big", V: []LocalVariant{{BP: "mobile", St: "", P: map[string]string{"font-size": "40px"}}}},
}

// The same bytes as the editor's classesCSS (builder test/host/global-classes.test.ts).
func TestClassesCSS(t *testing.T) {
	want := `[data-wb-cls~="c_btn01"]:not(#_):not(#_){border-radius:99px !important}` + "\n" +
		`[data-wb-cls~="c_btn01"]:not(#_):not(#_):hover{color:red !important}` + "\n" +
		"@container (max-width:639px){\n" + `[data-wb-cls~="c_big01"]:not(#_):not(#_){font-size:40px !important}` + "\n}\n"
	if got := ClassesCSS(testClasses); got != want {
		t.Errorf("ClassesCSS:\n%s\nwant\n%s", got, want)
	}
	if ClassesCSS(nil) != "" || ClassesCSS(LocalStyles{"bad": testClasses["c_btn01"]}) != "" {
		t.Error("no or bad classes print nothing")
	}
	if ParseClasses("") != nil || ParseClasses("x") != nil || len(ParseClasses(`{"c_btn01":{"label":"B","v":[]}}`)) != 1 {
		t.Error("ParseClasses")
	}
}

func TestCheckClasses(t *testing.T) {
	if p := CheckClasses(testClasses); len(p) != 0 {
		t.Fatalf("valid classes: %v", p)
	}
	for name, l := range map[string]LocalStyles{
		"bad id":     {"C_BTN": {Label: "x"}},
		"no name":    {"c_btn01": {Label: "  "}},
		"html name":  {"c_btn01": {Label: "<b>x</b>"}},
		"bad device": {"c_btn01": {Label: "x", V: []LocalVariant{{BP: "watch"}}}},
		"bad css":    {"c_btn01": {Label: "x", V: []LocalVariant{{P: map[string]string{"color": "red;}body{x:y"}}}}},
		"js url":     {"c_btn01": {Label: "x", V: []LocalVariant{{P: map[string]string{"background": "url(javascript:alert(1))"}}}}},
	} {
		if p := CheckClasses(l); len(p) == 0 {
			t.Errorf("%s: accepted", name)
		}
	}
}

func TestClsValidation(t *testing.T) {
	base, err := os.ReadFile("testdata/render/initial.doc.json")
	if err != nil {
		t.Fatal(err)
	}
	// with sets cls on the first section of the given kind (or the first section).
	with := func(kind string, cls any) []byte {
		var d map[string]any
		if err := json.Unmarshal(base, &d); err != nil {
			t.Fatal(err)
		}
		secs := d["sections"].([]any)
		s := secs[0].(map[string]any)
		if kind == KindCode {
			s = map[string]any{"id": "s_code1", "kind": KindCode, "content": map[string]any{}}
			d["sections"] = append(secs, s)
		} else if kind == KindSlot {
			s = map[string]any{"id": "s_slot1", "kind": KindSlot}
			d["sections"] = append(secs, s)
		}
		s["cls"] = cls
		raw, _ := json.Marshal(d)
		return raw
	}
	for _, tc := range []struct {
		name string
		raw  []byte
		ok   bool
	}{
		{"valid", with("", map[string]any{"title": []string{"c_btn01", "c_big01"}}), true},
		{"bad id", with("", map[string]any{"title": []string{"nope"}}), false},
		{"bad key", with("", map[string]any{"$x": []string{"c_btn01"}}), false},
		{"too many", with("", map[string]any{"title": []string{"c_aaaa1", "c_aaaa2", "c_aaaa3", "c_aaaa4", "c_aaaa5", "c_aaaa6", "c_aaaa7", "c_aaaa8", "c_aaaa9"}}), false},
		{"code kind", with(KindCode, map[string]any{"title": []string{"c_btn01"}}), false},
		{"slot kind", with(KindSlot, map[string]any{"title": []string{"c_btn01"}}), false},
	} {
		res, err := ParseDoc(tc.raw, DocOptions{})
		if err != nil {
			t.Fatalf("%s: %v", tc.name, err)
		}
		if res.Valid() != tc.ok {
			t.Errorf("%s: valid %v, want %v: %v", tc.name, res.Valid(), tc.ok, res.Errors)
		}
	}
	if !strings.Contains(ClassSelector("c_btn01"), `~="c_btn01"`) {
		t.Error("selector")
	}
}
