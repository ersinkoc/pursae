package server

import (
	"html"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

const panelAdminJSON = `,
  "admin": {
    "title": "Starter <panel>", "welcome": "Hello", "simple_menu": true,
    "cards": [
      {"title": "Look", "description": "Colors", "icon": "dashicons-art", "color": "#1d4ed8", "link": "settings:look"},
      {"title": "Owner only", "link": "settings:owner"},
      {"title": "News", "link": "edit"},
      {"title": "Sample", "link": "page:sample-page"},
      {"title": "Gone", "link": "page:no-such-page"},
      {"title": "Add-ons", "link": "plugins"},
      {"title": "Missing plugin", "link": "admin?page=not-installed"}
    ],
    "pages": [
      {"id": "look", "title": "Look page", "settings": ["footer_text", "accent", "show_sidebar"], "capability": "edit_pages"},
      {"id": "owner", "title": "Owner page", "sections": ["starter_options"]}
    ]
  }
}`

// panelManifest is the starter's theme.json with an admin object, title as given.
func panelManifest(t *testing.T, edits map[string]string) string {
	t.Helper()
	s := strings.TrimRight(starterManifest(t, nil), " \n")
	s = strings.TrimSuffix(s, "}") + strings.Replace(panelAdminJSON, "<panel>", "panel", 1)
	for from, to := range edits {
		if !strings.Contains(s, from) {
			t.Fatalf("manifest does not contain %q", from)
		}
		s = strings.Replace(s, from, to, 1)
	}
	return s
}

func TestThemeAdminManifest(t *testing.T) {
	m, err := parseThemeManifest([]byte(panelManifest(t, nil)))
	if err != nil || m.Admin == nil || len(m.Admin.Cards) != 7 {
		t.Fatalf("valid panel rejected: %v", err)
	}
	if m, err := parseThemeManifest([]byte(starterManifest(t, nil))); err != nil || m.Admin != nil {
		t.Fatalf("a theme without a panel: %v", err)
	}
	for name, tc := range map[string]struct {
		edits map[string]string
		want  string
	}{
		"markup":           {map[string]string{`"Starter panel"`: `"<b>x</b>"`}, "admin.title"},
		"no title":         {map[string]string{`"title": "News"`: `"title": ""`}, "admin.cards[2].title"},
		"icon":             {map[string]string{`"dashicons-art"`: `"x\" onclick=\""`}, "icon"},
		"color":            {map[string]string{`"#1d4ed8"`: `"red;}"`}, "color"},
		"external link":    {map[string]string{`"link": "edit"`: `"link": "https://example.com"`}, "admin.cards[2].link"},
		"scheme-less link": {map[string]string{`"link": "edit"`: `"link": "//example.com"`}, "admin.cards[2].link"},
		"script link":      {map[string]string{`"link": "edit"`: `"link": "javascript:alert(1)"`}, "admin.cards[2].link"},
		"parent link":      {map[string]string{`"link": "edit"`: `"link": "../wp-json/"`}, "admin.cards[2].link"},
		"unknown page":     {map[string]string{`"settings:look"`: `"settings:nope"`}, "not one of admin.pages"},
		"unknown setting":  {map[string]string{`["footer_text", "accent"`: `["blogname", "accent"`}, "not a customizer setting"},
		"unknown section":  {map[string]string{`"sections": ["starter_options"]}`: `"sections": ["title_tagline"]}`}, "not a customizer section"},
		"weak capability":  {map[string]string{`"capability": "edit_pages"`: `"capability": "read"`}, "capability"},
		"duplicate page":   {map[string]string{`{"id": "owner"`: `{"id": "look"`}, "listed twice"},
	} {
		if _, err := parseThemeManifest([]byte(panelManifest(t, tc.edits))); err == nil || !strings.Contains(err.Error(), tc.want) {
			t.Errorf("%s: got %v, want an error mentioning %q", name, err, tc.want)
		}
	}
}

// installPanelTheme installs a site whose active theme is the starter with a panel.
func installPanelTheme(t *testing.T) (base string, c *http.Client, srv *Server) {
	t.Helper()
	dir := t.TempDir()
	t.Setenv("PURSAE_THEMES_DIR", dir)
	if err := os.CopyFS(filepath.Join(dir, "starter"), os.DirFS(starterDir)); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "starter", "theme.json"), []byte(panelManifest(t, nil)), 0o644); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { unregisterTheme("starter") })
	ts, c, srv := testServerBuilderOff(t)
	if code, body, _ := post(t, c, ts.URL+"/wp-admin/install?step=2", url.Values{
		"weblog_title": {"Panel"}, "user_name": {"admin"}, "admin_password": {"correct horse"}, "admin_email": {"admin@example.test"},
	}); code != http.StatusOK {
		t.Fatalf("install: %d %s", code, body)
	}
	panelLogin(t, c, ts.URL, "admin")
	_, body, _ := get(t, c, ts.URL+"/wp-admin/themes")
	m := regexp.MustCompile(`href="(/wp-admin/themes\?action=activate&amp;stylesheet=starter&amp;_wpnonce=[^"]+)"`).FindStringSubmatch(body)
	if m == nil {
		t.Fatal("no activate link for starter")
	}
	if code, body, _ := get(t, c, ts.URL+html.UnescapeString(m[1])); code != http.StatusFound {
		t.Fatalf("activate: %d %s", code, body)
	}
	return ts.URL, c, srv
}

func panelLogin(t *testing.T, c *http.Client, base, user string) {
	t.Helper()
	if code, _, _ := post(t, c, base+"/wp-login", url.Values{"log": {user}, "pwd": {"correct horse"}}); code != http.StatusFound {
		t.Fatalf("login %s: %d", user, code)
	}
}

func TestThemeAdminPanel(t *testing.T) {
	base, c, srv := installPanelTheme(t)
	page := func(path string) string {
		t.Helper()
		code, body, _ := get(t, c, base+path)
		if code != http.StatusOK {
			t.Fatalf("%s: %d %s", path, code, body)
		}
		return body
	}
	has := func(what, body string, want ...string) {
		t.Helper()
		for _, w := range want {
			if !strings.Contains(body, w) {
				t.Errorf("%s lacks %q", what, w)
			}
		}
	}
	lacks := func(what, body string, not ...string) {
		t.Helper()
		for _, w := range not {
			if strings.Contains(body, w) {
				t.Errorf("%s has %q", what, w)
			}
		}
	}

	// The start screen is the panel; the sidebar lists its cards and the way to the full menu.
	body := page("/wp-admin/")
	has("panel", body, `class="pursae-panel__cards"`, `href="/wp-admin/theme-panel?page=look"`, `href="/wp-admin/theme-panel?page=owner"`, `href="/wp-admin/edit"`, `>Sample<`, `href="/wp-admin/plugins"`, `>Advanced settings<`, `--panel-color:#1d4ed8`)
	lacks("panel", body, `>Gone<`, `>Missing plugin<`, `id="menu-settings"`, `id="menu-appearance"`, `>Simple menu<`)
	has("news list", page("/wp-admin/edit"), `<li class="wp-has-current-submenu wp-menu-open menu-top menu-theme-panel-2"`)

	// Advanced settings needs the nonce, is remembered, and offers the way back.
	if code, _, _ := get(t, c, base+"/wp-admin/theme-panel?menu=full"); code != http.StatusForbidden {
		t.Fatalf("menu switch without a nonce: %d", code)
	}
	sw := func(to, body string) {
		t.Helper()
		m := regexp.MustCompile(`href="(/wp-admin/theme-panel\?menu=` + to + `&amp;_wpnonce=[^"]+)"`).FindStringSubmatch(body)
		if m == nil {
			t.Fatalf("no switch to %s", to)
		}
		if code, _, loc := get(t, c, base+html.UnescapeString(m[1])); code != http.StatusFound || loc != "/wp-admin/" {
			t.Fatalf("switch to %s: %d %s", to, code, loc)
		}
	}
	sw("full", body)
	full := page("/wp-admin/")
	has("full menu", full, `id="menu-settings"`, `id="menu-appearance"`, `href="/wp-admin/theme-panel"`, `>Simple menu<`)
	lacks("full menu", full, `class="pursae-panel__cards"`)
	has("panel in the full menu", page("/wp-admin/theme-panel"), `class="pursae-panel__cards"`, `id="menu-settings"`)
	sw("simple", full)

	// A settings page writes only its own settings, through the Customizer's checks.
	form := page("/wp-admin/theme-panel?page=look")
	has("settings page", form, `name="theme_setting_footer_text"`, `name="theme_setting_accent"`, `value="#2271b1"`, `name="theme_setting_show_sidebar" type="checkbox" id="theme_setting_show_sidebar" value="1" checked="checked"`)
	lacks("settings page", form, `name="theme_setting_content_width"`)
	save := func(nonce string, v url.Values) (int, string, string) {
		v.Set("_wpnonce", nonce)
		return post(t, c, base+"/wp-admin/theme-panel?page=look", v)
	}
	nonce := formNonce(t, form)
	if code, _, _ := save("bad", url.Values{"theme_setting_footer_text": {"x"}}); code != http.StatusForbidden {
		t.Fatalf("bad nonce: %d", code)
	}
	code, body, _ := save(nonce, url.Values{"theme_setting_footer_text": {"Kept"}, "theme_setting_accent": {"red"}, "theme_setting_show_sidebar": {"1"}})
	if code != http.StatusOK || !strings.Contains(body, "Nothing was saved") || !strings.Contains(body, "Accent color") || !strings.Contains(body, `value="Kept"`) {
		t.Fatalf("invalid color: %d", code)
	}
	if mods := srv.themeMods("starter"); mods["footer_text"] != nil {
		t.Fatalf("an invalid form was saved: %v", mods)
	}
	code, body, loc := save(nonce, url.Values{"theme_setting_footer_text": {"Our <script>alert(1)</script>footer"}, "theme_setting_accent": {"#123456"},
		"theme_setting_content_width": {"wide"}, "theme_setting_custom_css": {"x"}})
	if code != http.StatusFound || loc != "/wp-admin/theme-panel?page=look&settings-updated=true" {
		t.Fatalf("save: %d %s %s", code, loc, body)
	}
	mods := srv.themeMods("starter")
	if mods["accent"] != "#123456" || mods["show_sidebar"] != false || mods["content_width"] != nil || mods["custom_css"] != nil || strings.Contains(mods["footer_text"].(string), "<") {
		t.Fatalf("saved %v", mods)
	}
	front := page("/")
	has("front page", front, "--starter-accent:#123456", "footer")
	lacks("front page", front, "<script>alert(1)", "has-sidebar")

	// An editor sees only what the role may open and cannot leave the short menu.
	pass := url.Values{"action": {"createuser"}, "user_login": {"eda"}, "email": {"eda@example.test"}, "pass1": {"correct horse"}, "pass2": {"correct horse"}, "pw_weak": {"on"}, "role": {"editor"},
		"_wpnonce_create-user": {""}}
	nu := page("/wp-admin/user-new")
	pass.Set("_wpnonce", formNonce(t, nu))
	if code, body, _ := post(t, c, base+"/wp-admin/user-new", pass); code != http.StatusFound {
		t.Fatalf("new user: %d %s", code, body)
	}
	panelLogin(t, c, base, "eda")
	body = page("/wp-admin/")
	has("editor's panel", body, `href="/wp-admin/theme-panel?page=look"`, `href="/wp-admin/edit"`)
	lacks("editor's panel", body, `theme-panel?page=owner`, `href="/wp-admin/plugins"`, `>Advanced settings<`, `menu=full`)
	if code, _, _ := get(t, c, base+"/wp-admin/theme-panel?page=owner"); code != http.StatusForbidden {
		t.Fatalf("editor opens the owner page: %d", code)
	}
	if code, _, _ := get(t, c, base+"/wp-admin/theme-panel?menu=full"); code != http.StatusForbidden {
		t.Fatalf("editor opens the full menu: %d", code)
	}
	page("/wp-admin/theme-panel?page=look")
}
