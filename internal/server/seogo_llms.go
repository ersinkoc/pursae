package server

import (
	"context"
	"fmt"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/net/html"
	"golang.org/x/net/html/atom"

	"wpgo/internal/store"
	"wpgo/internal/wp"
)

// /llms.txt and /llms-full.txt (https://llmstxt.org): a Markdown index of the site for AI assistants,
// and the same list with each entry's text. Both list what the XML sitemaps list (published, not
// noindexed, no password, not excluded) in the request's language, always as a logged-out visitor
// sees it: a members-only post is listed by title and link, never with its text.

const (
	seogoLLMSLimit   = 100              // entries per content type
	seogoLLMSMax     = 1000             // the highest setting
	seogoLLMSBytes   = 2 << 20          // llms-full.txt stops adding entries here
	seogoLLMSBudget  = 20 * time.Second // and after this long
	seogoLLMSTTL     = time.Minute
	seogoLLMSEntries = 32
)

// seogoLLMSCache keeps the built files for a minute, also while page caching is off: building
// llms-full.txt renders every entry, so repeated requests must not each do that. Builds run one at a
// time. purgePost and purgeAll clear it, so a post made private leaves at once.
type seogoLLMSCache struct {
	build sync.Mutex // held while building
	mu    sync.Mutex
	gen   uint64
	files map[string]seogoLLMSFile
}

type seogoLLMSFile struct {
	body string
	at   time.Time
}

func (l *seogoLLMSCache) clear() {
	l.mu.Lock()
	l.gen++
	l.files = nil
	l.mu.Unlock()
}

func (l *seogoLLMSCache) get(key string) (body string, gen uint64, ok bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	f, ok := l.files[key]
	return f.body, l.gen, ok && time.Since(f.at) < seogoLLMSTTL
}

// put stores a file unless the content changed while it was built (gen is from before the build).
func (l *seogoLLMSCache) put(key, body string, gen uint64) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.gen != gen {
		return
	}
	if l.files == nil || len(l.files) >= seogoLLMSEntries {
		l.files = map[string]seogoLLMSFile{}
	}
	l.files[key] = seogoLLMSFile{body, time.Now()}
}

// seogoLLMS serves /llms.txt (full false) and /llms-full.txt; false means a 404.
func (s *Server) seogoLLMS(c *gin.Context, full bool) bool {
	o := s.seogoOpts()
	if !s.settings.Bool("blog_public") || (full && !o.LLMSFull) {
		return false
	}
	ctx := c.Request.Context()
	key := fmt.Sprintf("%t %s", full, s.links(ctx).HomeURL("/"))
	if l := s.pllCurrent(ctx); s.golylangOn() && l != nil {
		key += " " + l.Slug
	}
	cache := &s.seogoRT().llms
	body, _, ok := cache.get(key)
	if !ok {
		cache.build.Lock()
		defer cache.build.Unlock()
		var gen uint64
		if body, gen, ok = cache.get(key); !ok { // built while this request waited
			body = s.seogoLLMSBuild(ctx, full)
			if ctx.Err() != nil {
				return true // the client left: the file may be incomplete
			}
			cache.put(key, body, gen)
		}
	}
	sitemapCacheTags(c)
	c.Header("X-Robots-Tag", "noindex, follow")
	c.Data(http.StatusOK, "text/plain; charset=utf-8", []byte(body))
	return true
}

func (s *Server) seogoLLMSBuild(ctx context.Context, full bool) string {
	o := s.seogoOpts()
	lb := s.links(ctx)
	var sb strings.Builder
	sb.WriteString("# " + defaultStr(llmsText(s.feedBlogInfo(ctx, "blogname")), lb.HomeURL("/")) + "\n")
	if d := llmsText(s.feedBlogInfo(ctx, "blogdescription")); d != "" {
		sb.WriteString("\n> " + d + "\n")
	}
	if t := strings.TrimSpace(o.LLMSIntro); t != "" {
		sb.WriteString("\n" + t + "\n")
	}
	if !full && o.LLMSFull {
		fmt.Fprintf(&sb, "\nThe text of the entries below is in [llms-full.txt](%s).\n", s.golylangURLFor(ctx, lb.HomeURL("/llms-full.txt")))
	}

	excluded := idSet(o.SitemapExclude)
	for id := range s.seogoStorePrivatePages(ctx) {
		excluded[id] = true
	}
	stop := time.Now().Add(seogoLLMSBudget)
	for _, typ := range s.seogoLLMSTypes(ctx) {
		for _, id := range s.gooPublicExclude(ctx, []string{typ}) { // Memberships "hide completely"
			excluded[id] = true
		}
		q := store.PostQuery{Types: []string{typ}, Statuses: []string{"publish"}, PerPage: o.LLMSLimit, Page: 1, OrderBy: "date", Order: "desc", NoTotal: true}
		if typ == "page" { // the oldest pages are the site's structure: home, about, contact
			q.OrderBy, q.Order = "id", "asc"
		}
		posts, _, _ := s.store.QueryPosts(ctx, q)
		headed := false
		for _, p := range posts {
			if ctx.Err() != nil {
				return sb.String()
			}
			view := s.seogoQueryForPost(ctx, p)
			loc := s.seogoPostLoc(ctx, lb, p)
			if view.Kind == "front-page" && !s.golylangOn() {
				loc = lb.HomeURL("/")
			}
			if !s.seogoIndexable(o, p, loc, excluded) {
				continue
			}
			if !headed {
				headed = true
				sb.WriteString("\n## " + s.seogoLLMSLabel(typ) + "\n")
				if !full {
					sb.WriteString("\n")
				}
			}
			title := defaultStr(llmsText(p.Title), loc)
			vp, restricted := s.seogoLLMSPost(ctx, p)
			desc := ""
			if view.Kind != "home" { // the posts page describes a listing
				sc := &seogoCtx{s: s, ctx: ctx, lb: lb, Kind: view.Kind, Post: vp}
				desc = strings.Join(strings.Fields(html.UnescapeString(sc.description())), " ")
			}
			if !full {
				fmt.Fprintf(&sb, "- [%s](%s)", mdEscape(title), mdURL(loc))
				if desc != "" {
					sb.WriteString(": " + desc)
				}
				sb.WriteString("\n")
				continue
			}
			text := ""
			if !restricted && view.Kind != "home" {
				text = s.seogoLLMSText(ctx, vp)
			}
			if text == "" {
				text = desc
			}
			entry := fmt.Sprintf("\n### %s\n\nURL: %s\n", title, loc)
			if text != "" {
				entry += "\n" + text + "\n"
			}
			if sb.Len()+len(entry) > seogoLLMSBytes || time.Now().After(stop) {
				fmt.Fprintf(&sb, "\nThis file is cut off here. The complete list is in [llms.txt](%s).\n", s.golylangURLFor(ctx, lb.HomeURL("/llms.txt")))
				return sb.String()
			}
			sb.WriteString(entry)
		}
	}
	return sb.String()
}

// golylangURLFor is a root file's URL in the request's language (the plain URL without Multi Language).
func (s *Server) golylangURLFor(ctx context.Context, link string) string {
	if l := s.pllCurrent(ctx); s.golylangOn() && l != nil {
		return s.pllConvert(ctx, s.links(ctx).Home, link, l, "home", s.pllOpts())
	}
	return link
}

// seogoLLMSTypes are the post types the sitemaps list, pages first.
func (s *Server) seogoLLMSTypes(ctx context.Context) []string {
	o := s.seogoOpts()
	out := []string{}
	for _, t := range s.sitemapPostTypes(ctx) {
		if to := o.seogoType(t); !to.Sitemap || to.Noindex || to.Disabled {
			continue
		}
		if t == "page" {
			out = append([]string{t}, out...)
		} else {
			out = append(out, t)
		}
	}
	return out
}

func (s *Server) seogoLLMSLabel(typ string) string {
	if typ == "product" {
		return "Products"
	}
	return defaultStr(llmsText(labelsFor(typ).Name), typ)
}

// seogoLLMSPost is the post as a logged-out visitor may read it, and whether Memberships keeps its
// text from them. A product has viewing rules of its own next to the content rules.
func (s *Server) seogoLLMSPost(ctx context.Context, p *store.Post) (*store.Post, bool) {
	if !s.gooOn() || !s.gooExtOn(gmemKey) {
		return p, false
	}
	plans := s.gmemPostPlans(ctx, p.ID)
	if p.Type == "product" {
		plans = append(plans, s.gmemProductPlans(ctx, &gooProduct{ID: p.ID, Type: "simple"}, "view")...)
	}
	if ok, _ := s.gmemPostAccess(ctx, nil, p.ID, plans); ok {
		return s.seogoMembersPost(ctx, nil, p), false
	}
	cp := *p
	cp.Content = ""
	if s.gooExtBool(gmemKey, "show_excerpts") {
		cp.Excerpt = s.gmemShortcodesFor(ctx, nil, cp.Excerpt)
	} else {
		cp.Excerpt = ""
	}
	return &cp, true
}

// seogoLLMSText is the Markdown of what a visitor reads on the post's page.
func (s *Server) seogoLLMSText(ctx context.Context, p *store.Post) string {
	content := ""
	if p.Type == "product" { // stored text: a product page is mostly the shop's own controls
		content = shortcodeRe.ReplaceAllString(stripBlocks(p.Content), "")
	} else {
		content, _ = s.seogoVisibleContent(ctx, p)
	}
	return htmlMarkdown(content, s.links(ctx).HomeURL("/"))
}

// llmsText is a title or name as one line of text. Unlike plainText it keeps "[words in brackets]":
// titles run no shortcodes.
func llmsText(t string) string {
	return strings.Join(strings.Fields(html.UnescapeString(wp.StripTags(t))), " ")
}

// --- HTML to Markdown --------------------------------------------------------------------------

var mdSpecial = strings.NewReplacer(`\`, `\\`, "[", `\[`, "]", `\]`)

func mdEscape(t string) string { return mdSpecial.Replace(t) }

// mdURL keeps a URL inside the parentheses of a Markdown link.
func mdURL(u string) string {
	return strings.NewReplacer(" ", "%20", "(", "%28", ")", "%29", "\n", "", "\r", "").Replace(u)
}

var mdBlankRe = regexp.MustCompile(`\n{3,}`)

// htmlMarkdown turns rendered HTML into plain Markdown: headings (one page is a "###" entry of
// llms-full.txt, so they start at "####"), paragraphs, lists, quotes, code, tables, links and image
// texts. Scripts, styles, forms and other controls are dropped. home resolves relative links.
func htmlMarkdown(content, home string) string {
	if strings.TrimSpace(content) == "" {
		return ""
	}
	nodes, err := html.ParseFragment(strings.NewReader(content), &html.Node{Type: html.ElementNode, Data: "body", DataAtom: atom.Body})
	if err != nil {
		return ""
	}
	m := &mdWriter{home: home}
	for _, n := range nodes {
		m.node(n)
	}
	m.flush()
	return strings.TrimSpace(mdBlankRe.ReplaceAllString(m.out.String(), "\n\n"))
}

type mdWriter struct {
	home   string
	out    strings.Builder
	line   strings.Builder // the inline text of the block being collected
	prefix string          // "> " of quotes
	marker string          // "- " or "1. " of the list item whose first line comes next
	indent string          // of nested list items
	list   bool            // the last block was a list item: the next one follows without a blank line
}

// flush ends the block being collected.
func (m *mdWriter) flush() { m.flushAs("") }

func (m *mdWriter) flushAs(head string) {
	t := strings.Join(strings.Fields(m.line.String()), " ")
	m.line.Reset()
	if t == "" {
		return
	}
	item := m.marker != ""
	if !item || !m.list {
		m.out.WriteString("\n")
	}
	lead := m.indent
	if item {
		lead = strings.TrimSuffix(m.indent, "  ") + m.marker
		m.marker = ""
	}
	m.list = item
	m.out.WriteString(m.prefix + lead + head + t + "\n")
}

func (m *mdWriter) children(n *html.Node) {
	for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
		m.node(ch)
	}
}

func (m *mdWriter) node(n *html.Node) {
	if n.Type == html.TextNode {
		m.line.WriteString(n.Data)
		return
	}
	if n.Type != html.ElementNode {
		return
	}
	switch n.DataAtom {
	case atom.Script, atom.Style, atom.Noscript, atom.Template, atom.Svg, atom.Form, atom.Button, atom.Select,
		atom.Input, atom.Textarea, atom.Iframe, atom.Object, atom.Canvas, atom.Head:
		return
	case atom.H1, atom.H2, atom.H3, atom.H4, atom.H5, atom.H6:
		m.flush()
		m.children(n)
		m.flushAs(strings.Repeat("#", min(int(n.Data[1]-'0')+2, 6)) + " ")
		m.list = false
	case atom.Br:
		m.line.WriteString(" ")
	case atom.Ul, atom.Ol:
		m.flush()
		m.marker = ""
		i := 0
		for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
			if ch.Type != html.ElementNode {
				continue
			}
			i++
			mark := "- "
			if n.DataAtom == atom.Ol {
				mark = fmt.Sprintf("%d. ", i)
			}
			indent := m.indent
			m.indent, m.marker = indent+"  ", mark
			m.children(ch)
			m.flush()
			m.indent, m.marker = indent, ""
		}
	case atom.Blockquote:
		m.flush()
		prefix := m.prefix
		m.prefix += "> "
		m.children(n)
		m.flush()
		m.prefix = prefix
	case atom.Pre:
		m.flush()
		code := strings.Trim(nodeText(n), "\n")
		if strings.TrimSpace(code) != "" {
			fence := "```"
			for strings.Contains(code, fence) {
				fence += "`"
			}
			m.out.WriteString("\n" + fence + "\n" + code + "\n" + fence + "\n")
			m.list = false
		}
	case atom.Code:
		if t := strings.Join(strings.Fields(nodeText(n)), " "); t != "" {
			m.line.WriteString("`" + t + "`")
		}
	case atom.Tr:
		m.flush()
		first := true
		for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
			if ch.DataAtom != atom.Td && ch.DataAtom != atom.Th {
				continue
			}
			if !first {
				m.line.WriteString(" | ")
			}
			first = false
			m.line.WriteString(strings.Join(strings.Fields(nodeText(ch)), " "))
		}
		m.flush()
	case atom.Img:
		if alt := strings.TrimSpace(seogoAttr(n, "alt")); alt != "" {
			m.line.WriteString(" (" + alt + ") ")
		}
	case atom.A:
		text := strings.Join(strings.Fields(nodeText(n)), " ")
		href := mdLink(seogoAttr(n, "href"), m.home)
		if text == "" || href == "" {
			m.children(n)
			return
		}
		if strings.HasSuffix(m.line.String(), ")") { // adjacent links, as in a row of cards
			m.line.WriteString(" ")
		}
		m.line.WriteString("[" + mdEscape(text) + "](" + href + ")")
	case atom.P, atom.Div, atom.Section, atom.Article, atom.Header, atom.Footer, atom.Main, atom.Aside, atom.Figure,
		atom.Figcaption, atom.Table, atom.Thead, atom.Tbody, atom.Tfoot, atom.Caption, atom.Dl, atom.Dt, atom.Dd,
		atom.Details, atom.Summary, atom.Address, atom.Hr, atom.Li:
		m.flush()
		m.children(n)
		m.flush()
	default:
		m.children(n)
	}
}

// mdLink is a web link as an absolute URL; "" for anchors and other schemes (javascript:, data:).
func mdLink(href, home string) string {
	href = strings.TrimSpace(href)
	if strings.HasPrefix(href, "/") && !strings.HasPrefix(href, "//") {
		href = seogoAbsURL(home, href)
	}
	if l := strings.ToLower(href); !strings.HasPrefix(l, "https://") && !strings.HasPrefix(l, "http://") {
		return ""
	}
	return mdURL(href)
}

// nodeText is the text inside a node, without scripts and styles.
func nodeText(n *html.Node) string {
	if n.Type == html.TextNode {
		return n.Data
	}
	if n.DataAtom == atom.Script || n.DataAtom == atom.Style {
		return ""
	}
	var sb strings.Builder
	for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
		sb.WriteString(nodeText(ch))
	}
	return sb.String()
}
