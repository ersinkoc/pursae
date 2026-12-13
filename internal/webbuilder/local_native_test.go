package webbuilder

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// Local styles of builder sections (patch 0043): renderStatic prints them (upstream
// localStyles.ts nativeLocalCSS); NativeLocalCSS must print the same bytes. The render fixture
// "local" (testdata/render, written by make builder) holds the doc and what renderStatic made of it.
func TestNativeLocalCSSMatchesRenderStatic(t *testing.T) {
	var doc DocState
	readJSON(t, filepath.Join("testdata", "render", "local.doc.json"), &doc)
	var r struct {
		HTML string `json:"html"`
		CSS  string `json:"css"`
	}
	readJSON(t, filepath.Join("testdata", "render", "local.render.json"), &r)
	n := 0
	for _, s := range doc.Sections {
		if s.Local == nil {
			continue
		}
		css := NativeLocalCSS(s.ID, s.Local)
		if css == "" || !strings.Contains(r.CSS, css) {
			t.Errorf("section %s: renderStatic css lacks\n%s", s.ID, css)
		}
		n++
	}
	if n < 2 {
		t.Fatalf("fixture has %d sections with local styles", n)
	}
	// The published stylesheet passes the sanitizer as is.
	clean, changed, err := SanitizeCSS(r.CSS, CSSOptions{})
	if err != nil || changed {
		t.Errorf("sanitizer changed the local stylesheet (err %v):\n%s", err, clean)
	}
}

func TestNativeLocalCSS(t *testing.T) {
	l := LocalStyles{
		"title":            {V: []LocalVariant{{BP: "mobile", St: "", P: map[string]string{"font-size": "28px", "color": "blue!IMPORTANT"}}, {BP: "", St: "focus-visible", P: map[string]string{"outline": "2px solid red"}}}},
		"items.i_1.text":   {V: []LocalVariant{{BP: "", St: "", P: map[string]string{"color": " red "}}}},
		".dot":             {V: []LocalVariant{{BP: "", St: "", P: map[string]string{"color": "red"}}}},
		`x"]{}*{color:red`: {V: []LocalVariant{{BP: "", St: "", P: map[string]string{"color": "red"}}}},
	}
	// Every declaration important (renderers set some in the style attribute); one already so is kept.
	want := `[data-wb-el="s1:items.i_1.text"]:not(#_):not(#_){color:red !important}` + "\n" +
		`[data-wb-el="s1:title"]:not(#_):not(#_):focus-visible{outline:2px solid red !important}` + "\n" +
		"@container (max-width:639px){\n" + `[data-wb-el="s1:title"]:not(#_):not(#_){color:blue!IMPORTANT;font-size:28px !important}` + "\n}\n"
	if got := NativeLocalCSS("s1", l); got != want {
		t.Errorf("got:\n%s\nwant:\n%s", got, want)
	}
	if NativeLocalCSS("s1", nil) != "" {
		t.Error("nil local printed something")
	}
}

func TestParseDocNativeLocal(t *testing.T) {
	sec := func(local string) string {
		return `{"sections":[{"id":"a","kind":"hero","name":"n","hidden":false,"content":{},"items":[],"style":{"palette":"light","align":"left","padding":0,"titleSize":1,"hideOn":[]},"local":` + local + `}],"site":{"brand":"#000","fontPair":"plain","corners":"soft"}}`
	}
	// Any author: no unfiltered_html needed; the values are sanitized CSS.
	ok := mustParse(t, sec(`{"title":{"v":[{"bp":"tablet","st":"hover","p":{"color":"var(--x, #fff)","padding":"clamp(8px, 2vw, 24px)"}}]},"items.i_1.text":{"v":[]}}`), DocOptions{PathPrefix: "/doc"})
	if !ok.Valid() {
		t.Fatalf("valid local refused: %+v", ok.Errors)
	}
	if ok.Doc.Sections[0].Local["title"].V[0].P["color"] != "var(--x, #fff)" {
		t.Errorf("local not kept: %+v", ok.Doc.Sections[0].Local)
	}
	for name, c := range map[string]struct{ local, path string }{
		"key":    {`{"bad key":{"v":[]}}`, "/doc/sections/0/local/bad key"},
		"value":  {`{"title":{"v":[{"bp":"","st":"","p":{"background":"url(javascript:x)"}}]}}`, "/doc/sections/0/local/title/v/0/p/background"},
		"break":  {`{"title":{"v":[{"bp":"","st":"","p":{"color":"red}body{color:red"}}]}}`, "/doc/sections/0/local/title/v/0/p/color"},
		"device": {`{"title":{"v":[{"bp":"watch","st":"","p":{"color":"red"}}]}}`, "/doc/sections/0/local/title/v/0/bp"},
		"state":  {`{"title":{"v":[{"bp":"","st":"visited","p":{"color":"red"}}]}}`, "/doc/sections/0/local/title/v/0/st"},
	} {
		r := mustParse(t, sec(c.local), DocOptions{PathPrefix: "/doc"})
		if codes := errCodes(r); codes[c.path] != VErrCSS {
			t.Errorf("%s: errors %+v, want %s at %s", name, r.Errors, VErrCSS, c.path)
		}
	}
}

func readJSON(t *testing.T, file string, v any) {
	t.Helper()
	b, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, v); err != nil {
		t.Fatalf("%s: %v", file, err)
	}
}

// A builder section in a container cell (patch 0045) loads the family its local styles name.
func TestDocFontsNestedLocal(t *testing.T) {
	hero := Section{ID: "h", Kind: "hero", Local: LocalStyles{"title": {V: []LocalVariant{{P: map[string]string{"font-family": "'Lora', serif"}}}}}}
	d := DocState{Sections: []Section{{ID: "a", Kind: KindLayout, Items: []Item{{ID: "i1", Title: "layout", Sub: &hero}}}}}
	found := false
	for _, n := range DocFonts(&d) {
		found = found || n.Family == "Lora"
	}
	if !found {
		t.Errorf("DocFonts lacks the nested local font: %+v", DocFonts(&d))
	}
}
