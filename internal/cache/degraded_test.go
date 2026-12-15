package cache

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestDegradedResponseIsNotStored(t *testing.T) {
	c := New(func() Config { cfg := DefaultConfig(); cfg.ServerHint = HintNone; return cfg }(), Options{})
	degrade := true
	h := c.Middleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if degrade {
			MarkDegraded(r.Context())
		}
		w.Header().Set("Content-Type", "text/html; charset=UTF-8")
		_, _ = w.Write([]byte("<html>page</html>"))
	}))
	if s := status(do(h, "GET", "http://example.com/x/")); s == "hit" {
		t.Fatalf("first = %q", s)
	}
	if s := status(do(h, "GET", "http://example.com/x/")); s == "hit" {
		t.Fatal("a degraded render was served from the cache")
	}
	degrade = false
	do(h, "GET", "http://example.com/x/")
	if s := status(do(h, "GET", "http://example.com/x/")); s != "hit" {
		t.Fatalf("a complete render must be cached, got %q", s)
	}
}

func TestLateDegradedResponseIsNotStored(t *testing.T) {
	for _, when := range []string{"after-header", "after-body"} {
		t.Run(when, func(t *testing.T) {
			c := New(DefaultConfig(), Options{})
			calls := 0
			h := c.Middleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				calls++
				w.Header().Set("Content-Type", "text/html")
				w.WriteHeader(http.StatusOK)
				if when == "after-header" {
					MarkDegraded(r.Context())
				}
				_, _ = w.Write([]byte("partial"))
				if when == "after-body" {
					MarkDegraded(r.Context())
				}
				_, _ = w.Write([]byte(" page"))
			}))
			for i := 0; i < 2; i++ {
				w := do(h, http.MethodGet, "http://example.com/x/")
				if w.Body.String() != "partial page" {
					t.Fatalf("response body = %q", w.Body.String())
				}
			}
			if calls != 2 || c.Stats().Entries != 0 {
				t.Fatalf("calls=%d cached entries=%d", calls, c.Stats().Entries)
			}
		})
	}
}

// A visitor who leaves while the page renders cancels its database queries and plugin calls, so
// the page may lack their output without anything having reported it: it must not be stored.
func TestCancelledRenderIsNotStored(t *testing.T) {
	c := New(DefaultConfig(), Options{})
	var cancel context.CancelFunc
	body := "<html>blank</html>"
	h := c.Middleware(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		if cancel != nil {
			cancel()
		}
		w.Header().Set("Content-Type", "text/html; charset=UTF-8")
		_, _ = w.Write([]byte(body))
	}))
	r := httptest.NewRequest(http.MethodGet, "http://example.com/x/", nil)
	ctx, stop := context.WithCancel(r.Context())
	cancel = stop
	h.ServeHTTP(httptest.NewRecorder(), r.WithContext(ctx))
	if n := c.Stats().Entries; n != 0 {
		t.Fatalf("a render whose visitor left was stored (%d entries)", n)
	}

	cancel, body = nil, "<html>full</html>"
	if w := do(h, http.MethodGet, "http://example.com/x/"); status(w) == "hit" || w.Body.String() != body {
		t.Fatalf("next visitor: %q %q", status(w), w.Body.String())
	}
	if w := do(h, http.MethodGet, "http://example.com/x/"); status(w) != "hit" || w.Body.String() != body {
		t.Fatalf("a complete render must be cached: %q %q", status(w), w.Body.String())
	}
}
