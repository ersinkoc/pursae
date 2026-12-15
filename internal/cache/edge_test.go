package cache

import (
	"strings"
	"testing"
	"time"
)

func TestEdgeHints(t *testing.T) {
	_, _, h := newTestCache(t, func(cfg *Config) {
		cfg.Edge = EdgeConfig{Enabled: true, MaxAge: 300 * time.Second, StaleIfError: time.Hour, TagPrefix: "p-"}
	})
	for i := 0; i < 2; i++ {
		w := do(h, "GET", "http://example.com/p/")
		if got := w.Header().Get(edgeHeader); got != "public, max-age=300, stale-if-error=3600" {
			t.Fatalf("request %d: %s = %q", i, edgeHeader, got)
		}
		if got := w.Header().Get("Cache-Control"); got != "public, s-maxage=300, max-age=0" {
			t.Fatalf("Cache-Control = %q", got)
		}
		if w.Header().Get("Age") != "" {
			t.Fatal("an Age next to a remaining lifetime makes the edge copy stale on arrival")
		}
		tags := "," + w.Header().Get("Cache-Tag") + ","
		if !strings.Contains(tags, ","+EdgeAllTag("p-")+",") || !strings.Contains(tags, ","+EdgePathTag("p-", "/p")+",") {
			t.Fatalf("Cache-Tag = %q", tags)
		}
	}
}

func TestEdgeNeverKeepsPrivateAnswers(t *testing.T) {
	_, _, h := newTestCache(t, func(cfg *Config) { cfg.Edge = EdgeConfig{Enabled: true, TagPrefix: "p-"} })
	w := do(h, "GET", "http://example.com/p/", "Cookie", DefaultLoginCookie+"=abc")
	if got := w.Header().Get(edgeHeader); got != "no-store" || w.Header().Get("Cache-Tag") != "" {
		t.Fatalf("signed in: %q tags %q", got, w.Header().Get("Cache-Tag"))
	}
	_, _, h = newTestCache(t, func(cfg *Config) {
		cfg.Edge, cfg.CacheMobileSeparately = EdgeConfig{Enabled: true, TagPrefix: "p-"}, true
	})
	if got := do(h, "GET", "http://example.com/p/").Header().Get(edgeHeader); got != "no-store" {
		t.Fatalf("separate mobile copies: %q", got)
	}
	_, _, h = newTestCache(t, nil)
	if got := do(h, "GET", "http://example.com/p/").Header().Get(edgeHeader); got != "" {
		t.Fatalf("off: %q", got)
	}
}

func TestEdgeTag(t *testing.T) {
	if got := EdgeTag("p-", "post:12"); got != "p-post:12" {
		t.Fatal(got)
	}
	for _, bad := range []string{"a b", "a,b", "ürün"} {
		if got := EdgeTag("p-", bad); !strings.HasPrefix(got, "p-h-") || strings.ContainsAny(got, " ,") {
			t.Fatalf("%q → %q", bad, got)
		}
	}
	if EdgePathTag("p-", "/a/") != EdgePathTag("p-", "/a") || EdgePathTag("p-", "/a") == EdgePathTag("p-", "/b") {
		t.Fatal("path tags")
	}
}

// A capped proxy lifetime counts from the moment the proxy fetches the page, however old the entry is.
func TestProxyMaxAgeOldEntry(t *testing.T) {
	now := time.Unix(1_700_000_000, 0)
	cfg := DefaultConfig()
	cfg.ServerHint, cfg.ProxyMaxAge = HintGeneric, 300*time.Second
	h := New(cfg, Options{Now: func() time.Time { return now }}).Middleware(&testApp{})
	do(h, "GET", "http://example.com/p/")
	now = now.Add(time.Hour)
	w := do(h, "GET", "http://example.com/p/")
	if status(w) != "hit" || w.Header().Get("Age") != "" || w.Header().Get("Cache-Control") != "public, s-maxage=300, max-age=0" {
		t.Fatalf("%s age=%q %q", status(w), w.Header().Get("Age"), w.Header().Get("Cache-Control"))
	}
}
