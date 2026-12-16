package server

import (
	"context"
	"fmt"
	"html"
	"html/template"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"wpgo/internal/links"
	"wpgo/internal/plugins"
	"wpgo/internal/store"
)

// A theme's admin panel (docs/theme-package.md, "Admin panel"): theme.json's "admin" object gives the
// people who run the site a start screen of cards instead of the whole admin. Each card opens an admin
// screen, a page of the site in the editor, or one of the theme's own settings pages, which edit the
// theme's Customizer settings in a plain form. With simple_menu the sidebar lists only the cards until an
// administrator opens "Advanced settings". Everything is declarative: a theme still runs no code in the
// admin, and the panel never grants anything (a card shows only when the user may open its screen).

type themeAdmin struct {
	Title      string           `json:"title"`
	Welcome    string           `json:"welcome"`
	SimpleMenu bool             `json:"simple_menu"`
	Cards      []themeAdminCard `json:"cards"`
	Pages      []themeAdminPage `json:"pages"`
}

type themeAdminCard struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Icon        string `json:"icon"`  // a dashicon, "dashicons-admin-home"
	Color       string `json:"color"` // a hex color
	// Link is "settings:<page id>" (a page of Pages), "page:<slug>" or "page:front" (a page of the site in
	// the editor), or an admin address as the admin menu has it ("edit", "nav-menus", "admin?page=wpcf7").
	Link       string `json:"link"`
	Capability string `json:"capability"`
}

// themeAdminPage is a settings page: whole Customizer sections, single settings, or both.
type themeAdminPage struct {
	ID          string   `json:"id"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Sections    []string `json:"sections"`
	Settings    []string `json:"settings"`
	Capability  string   `json:"capability"` // edit_theme_options unless the theme opens the page to editors
}

var (
	themeAdminLinkRe = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*(\?[A-Za-z0-9_=&.%-]+)?$`)
	themeAdminIconRe = regexp.MustCompile(`^dashicons-[a-z0-9]+(-[a-z0-9]+)*$`)
	themeAdminSlugRe = regexp.MustCompile(`^[^\s/<>"'?#&]{1,200}$`)
)

// themeAdminCaps are the capabilities a card or page may ask for. Pages default to edit_theme_options.
var themeAdminCaps = map[string]bool{"edit_posts": true, "edit_pages": true, "edit_others_posts": true, "upload_files": true, "manage_categories": true,
	"moderate_comments": true, "edit_theme_options": true, "list_users": true, "manage_options": true}

// themeAdminPageCaps are the ones a settings page may be opened with: nothing below editing pages.
var themeAdminPageCaps = map[string]bool{"edit_pages": true, "edit_others_posts": true, "edit_theme_options": true, "manage_options": true}

const (
	themeAdminMaxCards  = 40
	themePanelScreenID  = "theme-panel"
	themePanelFullMeta  = "theme_panel_full_menu"
	themePanelMenuNonce = "theme-panel-menu"
)

// validateThemeAdmin checks theme.json's admin object against the manifest's Customizer settings.
func validateThemeAdmin(m *themeManifest, bad func(format string, args ...any)) {
	a := m.Admin
	if a == nil {
		return
	}
	line := func(at, v string, max int, required bool) {
		if (required && strings.TrimSpace(v) == "") || len([]rune(v)) > max || strings.ContainsAny(v, "<>\r\n") {
			bad("%s must be one line of %s%d characters without markup", at, map[bool]string{true: "1-", false: "at most "}[required], max)
		}
	}
	line("admin.title", a.Title, 80, true)
	line("admin.welcome", a.Welcome, 200, false)
	if len(a.Cards) == 0 || len(a.Cards) > themeAdminMaxCards {
		bad("admin.cards needs 1-%d cards", themeAdminMaxCards)
	}
	sections, settings := map[string]bool{}, map[string]bool{}
	for _, sec := range m.Customizer.Sections {
		sections[sec.ID] = true
		for _, st := range sec.Settings {
			settings[st.ID] = true
		}
	}
	pages := map[string]bool{}
	for i, p := range a.Pages {
		at := fmt.Sprintf("admin.pages[%d]", i)
		if !themeHandleRe.MatchString(p.ID) {
			bad("%s.id %q must match ^[a-z0-9]+([_-][a-z0-9]+)*$", at, p.ID)
		} else if pages[p.ID] {
			bad("%s.id %q is listed twice", at, p.ID)
		}
		pages[p.ID] = true
		line(at+".title", p.Title, 80, true)
		line(at+".description", p.Description, 300, false)
		if len(p.Sections)+len(p.Settings) == 0 {
			bad("%s needs sections or settings", at)
		}
		for _, id := range p.Sections {
			if !sections[id] {
				bad("%s.sections: %q is not a customizer section of the theme", at, id)
			}
		}
		for _, id := range p.Settings {
			if !settings[id] {
				bad("%s.settings: %q is not a customizer setting of the theme", at, id)
			}
		}
		if p.Capability != "" && !themeAdminPageCaps[p.Capability] {
			bad("%s.capability %q is not one of %s", at, p.Capability, strings.Join(sortedKeys(themeAdminPageCaps), ", "))
		}
	}
	for i, c := range a.Cards {
		at := fmt.Sprintf("admin.cards[%d]", i)
		line(at+".title", c.Title, 60, true)
		line(at+".description", c.Description, 160, false)
		if c.Icon != "" && !themeAdminIconRe.MatchString(c.Icon) {
			bad("%s.icon %q must be a dashicon (dashicons-admin-home)", at, c.Icon)
		}
		if c.Color != "" && sanitizeHex(c.Color) == "" {
			bad("%s.color %q is not a hex color", at, c.Color)
		}
		if c.Capability != "" && !themeAdminCaps[c.Capability] {
			bad("%s.capability %q is not one of %s", at, c.Capability, strings.Join(sortedKeys(themeAdminCaps), ", "))
		}
		if id, ok := strings.CutPrefix(c.Link, "settings:"); ok {
			if !pages[id] {
				bad("%s.link: %q is not one of admin.pages", at, id)
			}
		} else if slug, ok := strings.CutPrefix(c.Link, "page:"); ok {
			if !themeAdminSlugRe.MatchString(slug) {
				bad("%s.link %q must name a page by its slug", at, c.Link)
			}
		} else if !themeAdminLinkRe.MatchString(c.Link) {
			bad("%s.link %q must be settings:<page>, page:<slug> or an admin address (\"edit?post_type=page\")", at, c.Link)
		}
	}
}

// themePanel is the active theme's panel, nil when it has none.
func (s *Server) themePanel() *themeAdmin {
	t := s.activeTheme()
	if t == nil || t.Package == nil {
		return nil
	}
	return t.Package.Manifest.Admin
}

// themePanelAdvanced reports whether a user may switch the simple menu off. Others keep the simple menu;
// what they may do is decided by their role, as always.
func themePanelAdvanced(u *store.User) bool { return u.Can("manage_options", nil) }

// themePanelSimple reports whether u gets the panel as the start screen and the short menu.
func (s *Server) themePanelSimple(u *store.User) bool {
	a := s.themePanel()
	if a == nil || !a.SimpleMenu {
		return false
	}
	full, _ := u.Meta[themePanelFullMeta].(bool)
	return !full || !themePanelAdvanced(u)
}

func (p *themeAdminPage) cap() string {
	if p.Capability != "" {
		return p.Capability
	}
	return "edit_theme_options"
}

func (a *themeAdmin) page(id string) *themeAdminPage {
	for i := range a.Pages {
		if a.Pages[i].ID == id {
			return &a.Pages[i]
		}
	}
	return nil
}

// themePanelCard is a card the current user can open; URL is relative to /wp-admin/.
type themePanelCard struct {
	Title, Description, Icon, Color, URL string
}

// themePanelCards are the cards u may open. menu is the user's full admin menu: an admin address shows
// when that menu has it (so the card of a plugin that is off, or of a screen the role lacks, is left out);
// for a screen that is not in the menu the card names its capability.
func (s *Server) themePanelCards(ctx context.Context, a *themeAdmin, u *store.User, menu []*menuTop) []themePanelCard {
	inMenu := map[string]bool{}
	for _, top := range menu {
		if top.Separator {
			continue
		}
		inMenu[top.Slug] = true
		for _, sub := range top.Sub {
			inMenu[sub.Slug] = true
		}
	}
	var out []themePanelCard
	for _, c := range a.Cards {
		if c.Capability != "" && !u.Can(c.Capability, nil) {
			continue
		}
		v := themePanelCard{Title: c.Title, Description: c.Description, Icon: c.Icon, Color: sanitizeHex(c.Color), URL: c.Link}
		if v.Icon == "" {
			v.Icon = "dashicons-admin-generic"
		}
		if id, ok := strings.CutPrefix(c.Link, "settings:"); ok {
			p := a.page(id)
			if p == nil || !u.Can(p.cap(), nil) {
				continue
			}
			v.URL = themePanelScreenID + "?page=" + id
		} else if slug, ok := strings.CutPrefix(c.Link, "page:"); ok {
			p := s.themePanelSitePage(ctx, slug)
			if p == nil || !u.Can("edit_post", p) {
				continue
			}
			v.URL = strings.TrimPrefix(links.EditLink(p.ID), "/wp-admin/")
		} else if c.Capability == "" && !inMenu[c.Link] {
			continue
		}
		out = append(out, v)
	}
	return out
}

// themePanelSitePage finds the page of a "page:" link: the static front page or a page by its slug.
func (s *Server) themePanelSitePage(ctx context.Context, slug string) *store.Post {
	var id int64
	if slug == "front" {
		if s.settings.String("show_on_front") != "page" {
			return nil
		}
		id = int64(s.settings.Int("page_on_front"))
	} else if err := s.store.Pool.QueryRow(ctx, `SELECT id FROM posts WHERE type = 'page' AND slug = $1 AND status <> 'trash' ORDER BY id LIMIT 1`, slug).Scan(&id); err != nil {
		return nil
	}
	p, err := s.store.GetPost(ctx, id)
	if err != nil || p.Type != "page" || p.Status == "trash" {
		return nil
	}
	return p
}

// themePanelView puts the panel into an admin screen that is about to be rendered: the cards of the panel
// screen, and the sidebar (the short menu, or the panel and the way back to it in the full one). It runs
// after every plugin added its menus.
func (s *Server) themePanelView(c *gin.Context, v *adminView) {
	a := s.themePanel()
	if a == nil {
		return
	}
	cards := s.themePanelCards(c, a, v.User, v.Menu)
	if d, ok := v.Data.(*themePanelData); ok {
		d.Cards = cards
	}
	if len(cards) == 0 {
		return
	}
	home := &menuTop{Slug: themePanelScreenID, Title: template.HTML(html.EscapeString(a.Title)), ID: "menu-" + themePanelScreenID, Icon: "dashicons-screenoptions",
		Current: v.Screen == themePanelScreenID}
	sw := &menuTop{ID: "menu-" + themePanelScreenID + "-switch", First: true, Last: true}
	link := func(to string) string {
		return themePanelScreenID + "?menu=" + to + "&_wpnonce=" + url.QueryEscape(s.nonce(c, themePanelMenuNonce))
	}
	if !s.themePanelSimple(v.User) {
		at := 0
		if len(v.Menu) > 0 && v.Menu[0].ID == "menu-dashboard" {
			at = 1
			v.Menu[0].Last = false
		}
		home.First, home.Last = at == 0, at == len(v.Menu) || v.Menu[at].Separator
		v.Menu = append(append(append([]*menuTop{}, v.Menu[:at]...), home), v.Menu[at:]...)
		if a.SimpleMenu {
			sw.Slug, sw.Title, sw.Icon = link("simple"), "Simple menu", "dashicons-editor-contract"
			v.Menu = append(v.Menu, &menuTop{Separator: true}, sw)
		}
		return
	}
	// The short menu. The current card is the one of this very address, then of its submenu entry, then of
	// its section (editing a post marks the card that lists the posts).
	here := strings.TrimPrefix(c.Request.URL.Path, "/wp-admin/")
	if q := c.Request.URL.RawQuery; q != "" {
		here += "?" + q
	}
	want := []string{here, v.Screen}
	for _, top := range v.Menu {
		if !top.Current {
			continue
		}
		for _, sub := range top.Sub {
			if sub.Current {
				want = append(want, sub.Slug)
			}
		}
		want = append(want, top.Slug)
	}
	current := -1
	for _, w := range want {
		for i, card := range cards {
			if current < 0 && w != "" && card.URL == w {
				current = i
			}
		}
	}
	home.Slug, home.Current = "", v.Screen == "" || v.Screen == themePanelScreenID
	menu := []*menuTop{home}
	for i, card := range cards {
		menu = append(menu, &menuTop{Slug: card.URL, Title: template.HTML(html.EscapeString(card.Title)), ID: "menu-" + themePanelScreenID + "-" + strconv.Itoa(i), Icon: card.Icon,
			Current: i == current && !home.Current})
	}
	menu[0].First, menu[len(menu)-1].Last = true, true
	if themePanelAdvanced(v.User) {
		sw.Slug, sw.Title, sw.Icon = link("full"), "Advanced settings", "dashicons-admin-settings"
		menu = append(menu, &menuTop{Separator: true}, sw)
	}
	v.Menu = menu
}

// Screens ---------------------------------------------------------------------------------

type themePanelData struct {
	Panel   *themeAdmin
	Cards   []themePanelCard
	HomeURL string
}

type themeSettingsData struct {
	Panel  *themeAdmin
	Page   *themeAdminPage
	Nonce  string
	Groups []themeSettingsGroup
}

type themeSettingsGroup struct {
	Title, Description string
	Rows               []template.HTML
}

// themePanelScreen is /wp-admin/theme-panel: the cards, a settings page (?page=) or the menu switch (?menu=).
func (s *Server) themePanelScreen(c *gin.Context) {
	a, u := s.themePanel(), currentUser(c)
	if a == nil {
		c.Redirect(http.StatusFound, "/wp-admin/")
		return
	}
	if m := c.Query("menu"); m == "full" || m == "simple" {
		if !themePanelAdvanced(u) {
			c.String(http.StatusForbidden, "Sorry, you are not allowed to access this page.")
			return
		}
		if !s.checkNonce(c, themePanelMenuNonce) {
			s.denyNonce(c)
			return
		}
		if err := s.setUserMeta(c, u, themePanelFullMeta, m == "full"); err != nil {
			c.String(http.StatusInternalServerError, internalError(c, err))
			return
		}
		c.Redirect(http.StatusFound, "/wp-admin/")
		return
	}
	if id := c.Query("page"); id != "" {
		s.themeSettingsScreen(c, a, id)
		return
	}
	if !u.Can("edit_posts", nil) {
		c.Redirect(http.StatusFound, "/wp-admin/profile")
		return
	}
	s.themePanelHome(c, a, themePanelScreenID)
}

// themePanelHome renders the cards, as the panel's own screen or in place of the Dashboard (screen "").
func (s *Server) themePanelHome(c *gin.Context, a *themeAdmin, screen string) {
	d := &themePanelData{Panel: a, HomeURL: s.links(c).HomeURL("/")} // themePanelView fills the cards
	s.adminPage(c, screen, a.Title, "toplevel_page_"+themePanelScreenID, "admin/theme-panel", d, s.themeLoadNotices(c)...)
}

// themeSettingsControls are a page's settings by group: its single settings first, then its sections.
func (p *themeAdminPage) themeSettingsControls(m *themeManifest) (groups []themeCzSection) {
	if len(p.Settings) > 0 {
		g := themeCzSection{}
		for _, id := range p.Settings {
			for _, sec := range m.Customizer.Sections {
				for _, st := range sec.Settings {
					if st.ID == id {
						g.Settings = append(g.Settings, st)
					}
				}
			}
		}
		groups = append(groups, g)
	}
	for _, id := range p.Sections {
		for _, sec := range m.Customizer.Sections {
			if sec.ID == id {
				groups = append(groups, sec)
			}
		}
	}
	return groups
}

func themeSettingInput(id string) string { return "theme_setting_" + id }

// themeSettingsScreen shows and saves a settings page. The values are the theme's Customizer settings
// (theme mods), checked by the Customizer's own rules; only the settings the page lists are written.
func (s *Server) themeSettingsScreen(c *gin.Context, a *themeAdmin, id string) {
	u, t := currentUser(c), s.activeTheme()
	p := a.page(id)
	if p == nil || !u.Can(p.cap(), nil) {
		c.String(http.StatusForbidden, "Sorry, you are not allowed to access this page.")
		return
	}
	screen, nonce := themePanelScreenID+"?page="+p.ID, "theme-settings_"+t.Slug+"_"+p.ID
	groups := p.themeSettingsControls(t.Package.Manifest)
	mods := s.themeMods(t.Slug)
	var notices []notice
	if c.Request.Method == http.MethodPost {
		if !s.checkNonce(c, nonce) {
			s.denyNonce(c)
			return
		}
		values := map[string]string{}
		var wrong []string
		for _, g := range groups {
			for _, st := range g.Settings {
				raw, ok := c.GetPostForm(themeSettingInput(st.ID))
				if st.Type == "checkbox" {
					raw, ok = map[bool]string{true: "1", false: "0"}[ok && raw == "1"], true
				}
				if !ok {
					continue
				}
				values["mod:"+st.ID] = raw
				if _, _, err := s.czSanitize(c, t, map[string]string{"mod:" + st.ID: raw}); err != nil {
					wrong = append(wrong, html.EscapeString(st.Label))
				}
				mods[st.ID] = raw // shown again when the page is not saved
			}
		}
		if len(wrong) > 0 {
			notices = append(notices, notice{Type: "error", Message: template.HTML("<strong>Nothing was saved. Check these fields:</strong> " + strings.Join(wrong, ", "))})
		} else {
			_, clean, err := s.czSanitize(c, t, values)
			if err == nil {
				err = s.settings.Set(c, map[string]any{"theme_mods_" + t.Slug: clean})
			}
			if err != nil {
				c.String(http.StatusInternalServerError, internalError(c, err))
				return
			}
			s.purgeAll(c)
			c.Redirect(http.StatusFound, "/wp-admin/"+screen+"&settings-updated=true")
			return
		}
	}
	d := themeSettingsData{Panel: a, Page: p, Nonce: s.nonce(c, nonce)}
	image, color := false, false
	for _, g := range groups {
		v := themeSettingsGroup{Title: g.Title, Description: g.Description}
		for _, st := range g.Settings {
			image, color = image || st.Type == "image", color || st.Type == "color"
			v.Rows = append(v.Rows, template.HTML(s.themeSettingRow(c, st, mods[st.ID], u.Can("upload_files", nil))))
		}
		d.Groups = append(d.Groups, v)
	}
	if image && u.Can("upload_files", nil) {
		s.enqueueMedia(c, 0)
		s.pageAssets(c).AddInline("media-editor", themeImageFieldJS)
	}
	if color {
		s.pageAssets(c).Script("jquery").AddInline("jquery", pluginColorFieldJS)
	}
	s.adminPage(c, screen, p.Title, themePanelScreenID+"_page_"+p.ID, "admin/theme-settings", d, notices...)
}

// themeSettingRow is the form row of a setting; v is the stored theme mod (nil: the default).
func (s *Server) themeSettingRow(ctx context.Context, st themeCzSettings, v any, upload bool) string {
	def, _ := themeCzDefault(st)
	name := themeSettingInput(st.ID)
	if st.Type == "image" {
		id := int64(modInt(map[string]any{"v": v}, "v", 0))
		if raw, ok := v.(string); ok {
			id, _ = strconv.ParseInt(strings.TrimSpace(raw), 10, 64)
		}
		if v == nil {
			id, _ = strconv.ParseInt(def, 10, 64)
		}
		return s.themeImageRow(ctx, name, st, id, upload)
	}
	f := plugins.SettingsField{ID: st.ID, Label: st.Label, Description: st.Description, Type: st.Type, Default: def}
	if st.Type == "number" {
		lo, hi := float64(themeCzMin(st)), float64(themeCzMax(st))
		f.Min, f.Max = &lo, &hi
	}
	for _, ch := range st.Choices {
		f.Options = append(f.Options, plugins.SettingsOption{Value: ch[0], Label: ch[1]})
	}
	if t, ok := v.(string); ok && t == "" {
		v = nil // an emptied setting falls back to its default, like in the Customizer
	}
	return pluginFieldRow(name, f, v)
}

// themeImageRow is the row of an image setting, whose value is an attachment id (themeImageFieldJS).
func (s *Server) themeImageRow(ctx context.Context, name string, st themeCzSettings, id int64, upload bool) string {
	e := html.EscapeString
	img := s.czImage(ctx, id)
	hidden := ""
	if img.ID == 0 {
		hidden = " hidden"
	}
	value := ""
	if img.ID > 0 {
		value = strconv.FormatInt(img.ID, 10)
	}
	var b strings.Builder
	b.WriteString(`<tr><th scope="row">` + e(st.Label) + `</th><td><div class="pursae-theme-image" data-title="` + e(st.Label) + `">` +
		`<input type="hidden" name="` + e(name) + `" value="` + value + `" />` +
		`<p class="pursae-theme-image__preview"` + hidden + `><img src="` + e(img.URL) + `" alt="" /></p>`)
	if upload {
		b.WriteString(`<button type="button" class="button pursae-theme-image__select" aria-label="` + e(st.Label) + `">Select image</button> ` +
			`<button type="button" class="button-link button-link-delete pursae-theme-image__remove"` + hidden + `>Remove</button>`)
	}
	b.WriteString(`</div>`)
	if st.Description != "" {
		b.WriteString(`<p class="description">` + e(st.Description) + `</p>`)
	}
	b.WriteString("</td></tr>\n")
	return b.String()
}

// themeImageFieldJS opens the media library for image settings and keeps the attachment id and preview.
const themeImageFieldJS = `jQuery( function( $ ) {
	function show( $w, id, url ) {
		$w.find( 'input' ).val( id ).trigger( 'change' );
		$w.find( 'img' ).attr( 'src', url );
		$w.find( '.pursae-theme-image__preview, .pursae-theme-image__remove' ).prop( 'hidden', ! id );
	}
	$( '.pursae-theme-image' ).each( function() {
		var $w = $( this ), frame;
		$w.on( 'click', '.pursae-theme-image__select', function() {
			if ( ! frame ) {
				frame = wp.media( { title: $w.data( 'title' ), library: { type: 'image' }, button: { text: 'Use this image' }, multiple: false } );
				frame.on( 'select', function() {
					var a = frame.state().get( 'selection' ).first().toJSON();
					show( $w, a.id, a.sizes && a.sizes.medium ? a.sizes.medium.url : a.url );
				} );
			}
			frame.open();
		} );
		$w.on( 'click', '.pursae-theme-image__remove', function() { show( $w, '', '' ); } );
	} );
} );`
