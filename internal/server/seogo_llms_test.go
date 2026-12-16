package server

import (
	"context"
	"net/http"
	"strings"
	"testing"

	"wpgo/internal/store"
)

func TestHTMLMarkdown(t *testing.T) {
	in := `<h1>Title</h1><p>Some <strong>bold</strong> text with a <a href="/about">link [1]</a>, an
<a href="#x">anchor</a> and a <a href="javascript:alert(1)">script</a>.</p><script>evil()</script><style>p{}</style>
<ul><li>One</li><li><p>Two</p><ol><li>Inner</li></ol></li></ul>
<blockquote><p>Quoted</p></blockquote><pre><code>a  b
c</code></pre><table><tr><th>K</th><th>V</th></tr><tr><td>x</td><td>1</td></tr></table>
<form><label>Email</label><input></form><button>Buy</button><p><a href="https://a.test/(x)">A</a><a href="https://b.test/">B</a></p>`
	want := "### Title\n\nSome bold text with a [link \\[1\\]](https://site.test/about), an anchor and a script.\n\n" +
		"- One\n- Two\n  1. Inner\n\n> Quoted\n\n```\na  b\nc\n```\n\nK | V\n\nx | 1\n\n" +
		"[A](https://a.test/%28x%29) [B](https://b.test/)"
	if got := htmlMarkdown(in, "https://site.test/"); got != want {
		t.Errorf("got:\n%s\n\nwant:\n%s", got, want)
	}
	if got := htmlMarkdown(" \n", "https://site.test/"); got != "" {
		t.Errorf("empty content: %q", got)
	}
}

func TestLLMSText(t *testing.T) {
	if got := llmsText("Open [draft]\n<em>news</em> &amp; more"); got != "Open [draft] news & more" {
		t.Errorf("title = %q", got)
	}
}

func TestSEOGoLLMSCache(t *testing.T) {
	var l seogoLLMSCache
	_, gen, _ := l.get("a")
	l.put("a", "one", gen)
	if b, _, ok := l.get("a"); !ok || b != "one" {
		t.Fatalf("stored file: %q %t", b, ok)
	}
	l.clear()
	if _, _, ok := l.get("a"); ok {
		t.Error("a purge kept the file")
	}
	l.put("a", "stale", gen) // built before the purge
	if _, _, ok := l.get("a"); ok {
		t.Error("a file built before the purge was stored after it")
	}
}

func TestSEOGoLLMS(t *testing.T) {
	base, c, srv := gooSite(t)
	ctx := context.Background()
	anon := &http.Client{}
	if code, _, _ := get(t, anon, base+"/llms.txt"); code != http.StatusNotFound {
		t.Errorf("llms.txt while Pursae SEO is off: %d", code)
	}
	seogoToggle(t, c, base, "activate")

	mk := func(p *store.Post) *store.Post {
		t.Helper()
		p.AuthorID, p.Status = 1, "publish"
		if p.Meta == nil {
			p.Meta = map[string]any{}
		}
		if err := srv.store.InsertPost(ctx, p); err != nil {
			t.Fatal(err)
		}
		srv.purgePost(ctx, p)
		return p
	}
	open := mk(&store.Post{Type: "post", Slug: "llms-open", Title: "Open [draft] news", Excerpt: "Short summary.", Content: "<h2>Why</h2><p>Zeppelin body text.</p>"})
	mk(&store.Post{Type: "post", Slug: "llms-noindex", Title: "Noindexed entry", Content: "<p>x</p>", Meta: map[string]any{"_seogo_noindex": "noindex"}})
	mk(&store.Post{Type: "post", Slug: "llms-locked", Title: "Locked entry", Password: "pw", Content: "<p>Password body</p>"})
	secret := mk(&store.Post{Type: "post", Slug: "llms-members", Title: "Members digest", Content: "<p>Velvet secret body</p>"})
	product := gooMakeSimple(t, srv, "Velvet Teapot", 20, nil)
	teapot, err := srv.store.GetPost(ctx, product.ID)
	if err != nil {
		t.Fatal(err)
	}
	teapot.Content = "<p>Hidden teapot details</p>"
	if err := srv.store.UpdatePost(ctx, teapot, 1); err != nil {
		t.Fatal(err)
	}

	gxaOn(t, srv, gmemKey, true)
	plan := &gooMembershipPlan{Name: "Velvet", AccessMethod: "manual", AccessLength: "unlimited",
		Rules: gmemRules{ContentPostIDs: []int64{secret.ID}, ProductIDs: []int64{product.ID}, ProductRestrict: "view"}}
	if err := srv.gmemSavePlan(ctx, plan); err != nil {
		t.Fatal(err)
	}
	srv.purgeAll(ctx)

	// The administrator's session gets the visitor's file too.
	for who, client := range map[string]*http.Client{"visitor": anon, "administrator": c} {
		srv.purgeAll(ctx)
		code, idx, _ := get(t, client, base+"/llms.txt")
		if code != http.StatusOK || !strings.HasPrefix(idx, "# ") {
			t.Fatalf("%s: llms.txt: %d\n%s", who, code, idx)
		}
		for _, want := range []string{"## Posts", "## Products", `[Open \[draft\] news](http`, "): Short summary.", "[Velvet Teapot](", "[Members digest](", "/llms-full.txt"} {
			if !strings.Contains(idx, want) {
				t.Errorf("%s: llms.txt lacks %q:\n%s", who, want, idx)
			}
		}
		code, full, _ := get(t, client, base+"/llms-full.txt")
		if code != http.StatusOK || !strings.Contains(full, "### Open [draft] news") || !strings.Contains(full, "#### Why\n\nZeppelin body text.") {
			t.Errorf("%s: llms-full.txt: %d\n%s", who, code, full)
		}
		for _, hidden := range []string{"Noindexed entry", "Locked entry", "Password body", "Velvet secret body", "Hidden teapot details"} {
			if strings.Contains(idx, hidden) || strings.Contains(full, hidden) {
				t.Errorf("%s: %q is in llms.txt or llms-full.txt", who, hidden)
			}
		}
	}

	// A post made private leaves the files at once.
	open.Status = "private"
	if err := srv.store.UpdatePost(ctx, open, 1); err != nil {
		t.Fatal(err)
	}
	srv.purgePost(ctx, open)
	if _, full, _ := get(t, anon, base+"/llms-full.txt"); strings.Contains(full, "Zeppelin") {
		t.Error("a private post is still in llms-full.txt")
	}

	// Settings: the introduction shows, the full file can be switched off, and so can the module.
	save := func(edit func(o *seogoOptions)) {
		t.Helper()
		o := srv.seogoOpts().clone()
		edit(o)
		if err := srv.seogoSave(ctx, o); err != nil {
			t.Fatal(err)
		}
	}
	save(func(o *seogoOptions) { o.LLMSIntro, o.LLMSFull = "We sell teapots.", false })
	if _, idx, _ := get(t, anon, base+"/llms.txt"); !strings.Contains(idx, "\nWe sell teapots.\n") || strings.Contains(idx, "llms-full.txt") {
		t.Errorf("introduction or full link:\n%s", idx)
	}
	if code, _, _ := get(t, anon, base+"/llms-full.txt"); code != http.StatusNotFound {
		t.Errorf("llms-full.txt switched off: %d", code)
	}
	save(func(o *seogoOptions) { o.Modules["llms"] = false })
	if code, _, _ := get(t, anon, base+"/llms.txt"); code != http.StatusNotFound {
		t.Errorf("llms.txt with the module off: %d", code)
	}
}
