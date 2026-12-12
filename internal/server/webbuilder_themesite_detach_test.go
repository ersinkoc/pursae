package server

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"
)

// A site imported from a library theme's 1:1 pages (web_builder_site) must not depend on the theme
// package afterwards: the plan is to remove web-builder/site/ from the library themes, and sites that
// were built from them before must render the same. The test imports bean-there from a copy of the
// package, deletes the copy, and compares the front page and every local file it loads.

// wbDetachNonceRE: CSP nonces change on every request.
var wbDetachNonceRE = regexp.MustCompile(`nonce="[^"]*"`)

var wbDetachAssetRE = regexp.MustCompile(`(?:src|href)="(/[^"#?]*)(?:\?[^"]*)?"`)

func wbDetachFetch(t *testing.T, base, p string) (int, string) {
	t.Helper()
	resp, err := http.Get(base + p)
	if err != nil {
		t.Fatalf("GET %s: %v", p, err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	return resp.StatusCode, wbDetachNonceRE.ReplaceAllString(string(b), `nonce=""`)
}

// wbDetachSnapshot fetches a page and the local files it names: page HTML plus path → status:sha256.
func wbDetachSnapshot(t *testing.T, base, page string) (string, map[string]string) {
	t.Helper()
	code, body := wbDetachFetch(t, base, page)
	if code != http.StatusOK {
		t.Fatalf("GET %s: %d", page, code)
	}
	assets := map[string]string{}
	for _, m := range wbDetachAssetRE.FindAllStringSubmatch(body, -1) {
		p := m[1]
		if strings.HasPrefix(p, "//") || p == "/" || strings.HasSuffix(p, "/") {
			continue // other hosts and page links
		}
		if _, ok := assets[p]; ok {
			continue
		}
		c, b := wbDetachFetch(t, base, p)
		assets[p] = http.StatusText(c) + ":" + wbDetachHash(b)
	}
	return body, assets
}

func wbDetachHash(s string) string {
	sum := sha256.Sum256([]byte(s))
	return hex.EncodeToString(sum[:])
}

// wbDetachDiff shows the first differing line of two pages.
func wbDetachDiff(a, b string) string {
	al, bl := strings.Split(a, "\n"), strings.Split(b, "\n")
	for i := 0; i < len(al) && i < len(bl); i++ {
		if al[i] != bl[i] {
			return "line " + strconv.Itoa(i+1) + ":\n- " + wbDetachCut(al[i], bl[i]) + "\n+ " + wbDetachCut(bl[i], al[i])
		}
	}
	return "lines " + strconv.Itoa(len(al)) + " → " + strconv.Itoa(len(bl))
}

// wbDetachCut shows a around its first difference with o.
func wbDetachCut(a, o string) string {
	i := 0
	for i < len(a) && i < len(o) && a[i] == o[i] {
		i++
	}
	lo, hi := max(0, i-80), min(len(a), i+160)
	return a[lo:hi]
}

func TestWBThemeSiteSurvivesPackageRemoval(t *testing.T) {
	wbDetachCheck(t, "bean-there", []string{"/", "/menu/"})
}

// TestWBThemeSitesAllSurvivePackageRemoval runs the same check on the front page of every site theme
// of the library (about a minute): PURSAE_TEST_ALL_THEMES=1.
func TestWBThemeSitesAllSurvivePackageRemoval(t *testing.T) {
	if os.Getenv("PURSAE_TEST_ALL_THEMES") == "" {
		t.Skip("PURSAE_TEST_ALL_THEMES not set")
	}
	n := 0
	for _, lt := range dirLibraryThemes(os.DirFS(themeLibraryDir)) {
		if lt.Manifest.WebBuilderSite == "" {
			continue
		}
		n++
		t.Run(lt.Manifest.Slug, func(t *testing.T) { wbDetachCheck(t, lt.Manifest.Slug, []string{"/"}) })
	}
	if n == 0 {
		t.Fatal("no site themes in the library")
	}
}

// wbDetachCheck imports a library site theme from a copy of its package, removes the copy and checks
// that the given pages and the local files they load are unchanged.
func wbDetachCheck(t *testing.T, slug string, pages []string) {
	t.Helper()
	srv, base, admin, w := wizStart(t)

	lib := t.TempDir()
	if err := os.CopyFS(filepath.Join(lib, slug), os.DirFS(filepath.Join(themeLibraryDir, slug))); err != nil {
		t.Fatal(err)
	}
	srv.themeLibrary = os.DirFS(lib)

	// Stage the theme's pages as a site import and run it: templates, front page, published.
	code, v, _ := admin.do(http.MethodPost, "/web-builder/v2/themes/"+slug+"/site", nil, nil)
	if code != http.StatusOK {
		t.Fatalf("stage: %d %v", code, v)
	}
	u, _ := wbrObj(v)["url"].(string)
	m := wizIDRE.FindStringSubmatch(u)
	if m == nil {
		t.Fatalf("stage url %q", u)
	}
	id := m[1]
	code, analysis, _ := w.get(wbWizURL + "?import=" + id)
	if code != http.StatusOK {
		t.Fatalf("analysis: %d", code)
	}
	nonce := wizHiddenRE.FindStringSubmatch(analysis)
	if nonce == nil {
		t.Fatal("analysis has no nonce")
	}
	code, _, loc := w.postForm(wbWizURL+"?action=import&import="+id, url.Values{
		"_wpnonce": {nonce[1]}, "kit": {slug}, "templates": {"1"}, "front": {"1"}, "status": {"publish"}})
	if code != http.StatusSeeOther || !strings.Contains(loc, "action=result") {
		t.Fatalf("import: %d %q", code, loc)
	}
	if _, result, _ := w.get(loc); strings.Contains(result, "The import stopped") {
		t.Fatalf("import stopped: %s", wbSnippet(result, "notice"))
	}

	before := map[string]string{}
	beforeAssets := map[string]map[string]string{}
	for _, p := range pages {
		before[p], beforeAssets[p] = wbDetachSnapshot(t, base, p)
		for a, st := range beforeAssets[p] {
			if !strings.HasPrefix(st, "OK:") {
				t.Errorf("before removal %s loads %s: %s", p, a, st)
			}
			if strings.Contains(a, "/themes/"+slug+"/") || strings.HasPrefix(a, "/_theme/") {
				t.Errorf("%s loads %s from the theme package", p, a)
			}
		}
	}

	// Remove the package from the library (what deleting web-builder/site/ would do, and more).
	if err := os.RemoveAll(filepath.Join(lib, slug)); err != nil {
		t.Fatal(err)
	}
	srv.themeLibrary = os.DirFS(t.TempDir())

	for _, p := range pages {
		after, afterAssets := wbDetachSnapshot(t, base, p)
		if after != before[p] {
			t.Errorf("%s changed after the theme package was removed:\n%s", p, wbDetachDiff(before[p], after))
		}
		var diff []string
		for a, st := range beforeAssets[p] {
			if afterAssets[a] != st {
				diff = append(diff, a+": "+st+" → "+afterAssets[a])
			}
		}
		sort.Strings(diff)
		for _, d := range diff {
			t.Errorf("%s: %s", p, d)
		}
		if len(beforeAssets[p]) == 0 {
			t.Errorf("%s loads no local files; the test checks nothing", p)
		}
	}
}
