package cache

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"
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

// A page whose plugin fails on every render is kept for failedTTL from the second failure on, only
// inside Pursae Cache, and is complete again at the latest failedTTL after the plugin recovered.
func TestFailingPageIsKeptBriefly(t *testing.T) {
	for _, hint := range []ServerHint{HintNone, HintNginx, HintLiteSpeed, HintGeneric} {
		t.Run(string(hint), func(t *testing.T) {
			now := time.Now()
			cfg := DefaultConfig()
			cfg.ServerHint = hint
			c := New(cfg, Options{Now: func() time.Time { return now }})
			failing, renders := true, 0
			h := c.Middleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				renders++
				body := "full"
				if failing {
					MarkFailed(r.Context())
					body = "blank"
				}
				w.Header().Set("Content-Type", "text/html; charset=UTF-8")
				_, _ = w.Write([]byte("<html>" + body + "</html>"))
			}))
			get := func(want string, wantRenders int) {
				t.Helper()
				w := do(h, http.MethodGet, "http://example.com/x/")
				if w.Body.String() != "<html>"+want+"</html>" || renders != wantRenders {
					t.Fatalf("got %q after %d renders, want %q after %d", w.Body.String(), renders, want, wantRenders)
				}
				if want != "blank" {
					return
				}
				if cc := w.Header().Get("Cache-Control"); cc != "" && cc != "private, no-cache" {
					t.Fatalf("a browser or proxy may keep the failed page: Cache-Control %q", cc)
				}
				if v := w.Header().Get("X-Accel-Expires"); v != "" && v != "0" {
					t.Fatalf("X-Accel-Expires %q", v)
				}
				if v := w.Header().Get("X-LiteSpeed-Cache-Control"); v != "" && v != "no-cache" {
					t.Fatalf("X-LiteSpeed-Cache-Control %q", v)
				}
			}
			get("blank", 1) // may be a one-off: not stored
			get("blank", 2) // keeps failing: stored
			for range 5 {
				get("blank", 2)
			}
			now = now.Add(failedTTL)
			get("blank", 3) // still failing: stored again at once
			get("blank", 3)
			failing = false
			now = now.Add(failedTTL)
			get("full", 4)
			now = now.Add(time.Hour)
			get("full", 4) // the usual lifetime
			c.PurgeAll()
			failing = true
			get("blank", 5) // a success in between: the first failure is a one-off again
			failing = false
			get("full", 6)
		})
	}
}

func TestFailedPageNeverStoredWhenInterruptedOrPrivate(t *testing.T) {
	c := New(DefaultConfig(), Options{})
	h := c.Middleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		MarkFailed(r.Context())
		MarkDegraded(r.Context())
		w.Header().Set("Content-Type", "text/html")
		_, _ = w.Write([]byte("partial"))
	}))
	for range 4 {
		do(h, http.MethodGet, "http://example.com/x/")
	}
	if n := c.Stats().Entries; n != 0 {
		t.Fatalf("an interrupted render was stored (%d entries)", n)
	}
	for range 3 {
		if c.keepFailed(Decision{Key: "k", Private: true}) {
			t.Fatal("a failed private page was kept")
		}
	}
}

// Two slow failing renders that end after a complete one must not replace it.
func TestFailedPageDoesNotReplaceCompleteOne(t *testing.T) {
	c := New(DefaultConfig(), Options{})
	e, err := NewEntry("k", http.StatusOK, http.Header{"Content-Type": {"text/html"}}, []byte("full"), nil, time.Now(), time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	if err := c.store.Set(e); err != nil {
		t.Fatal(err)
	}
	c.keepFailed(Decision{Key: "k"})
	if c.keepFailed(Decision{Key: "k"}) {
		t.Fatal("a failed render would replace the complete page")
	}
}

func TestFailedPagesBounded(t *testing.T) {
	var f failedPages
	now := time.Now()
	for i := range 3 * maxFailedPages {
		f.fail(strconv.Itoa(i), now)
	}
	if len(f.m) > maxFailedPages {
		t.Fatalf("%d pages remembered", len(f.m))
	}
	if f.fail("x", now); f.fail("x", now.Add(failedWindow)) {
		t.Fatal("a failure long ago counts as the previous render")
	}
}
