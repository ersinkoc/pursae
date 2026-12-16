package plugins

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"wpgo/internal/cache"
)

func TestMemoryHostStorageDeleteAndList(t *testing.T) {
	h := NewMemoryHost()
	ctx := context.Background()
	for _, k := range []string{"order:3", "order:1", "order:2", "cfg"} {
		_ = h.StorageSet(ctx, "p", k, "v")
	}
	keys, _ := h.StorageList(ctx, "p", "order:", "", 2)
	if len(keys) != 2 || keys[0] != "order:1" || keys[1] != "order:2" {
		t.Fatalf("page 1 = %v", keys)
	}
	keys, _ = h.StorageList(ctx, "p", "order:", "order:2", 10)
	if len(keys) != 1 || keys[0] != "order:3" {
		t.Fatalf("page 2 = %v", keys)
	}
	_ = h.StorageDelete(ctx, "p", "order:1")
	if _, ok, _ := h.StorageGet(ctx, "p", "order:1"); ok {
		t.Fatal("key survived storage_delete")
	}
	if err := h.StorageDelete(ctx, "p", "missing"); err != nil {
		t.Fatal(err)
	}
}

func TestCheckRouteHeaders(t *testing.T) {
	got, err := checkRouteHeaders([]string{"stripe-signature", "X-Hub-Signature-256"})
	if err != nil || got[0] != "Stripe-Signature" || got[1] != "X-Hub-Signature-256" {
		t.Fatalf("got %v, %v", got, err)
	}
	for _, bad := range [][]string{{"Cookie"}, {"authorization"}, {"X-WP-Nonce"}, {"x-wp-nonce"}, {"Bad Header"}, {""}} {
		if _, err := checkRouteHeaders(bad); err == nil {
			t.Errorf("%v must be rejected", bad)
		}
	}
}

func TestServeRestContentTypeValidation(t *testing.T) {
	// ServeRest validates after the guest call; exercise the allow-list directly.
	for ct, want := range map[string]bool{"text/csv": true, "application/xml": true, "text/javascript": false, "application/json": false} {
		if RestContentTypes[ct] != want {
			t.Errorf("RestContentTypes[%q] = %v", ct, RestContentTypes[ct])
		}
	}
	var r RestResponse
	if err := json.Unmarshal([]byte(`{"status":200,"body":"a,b","content_type":"text/csv"}`), &r); err != nil || r.ContentType != "text/csv" {
		t.Fatalf("decode: %v %+v", err, r)
	}
}

// A page rendered while a plugin callback was skipped is incomplete and must not be cached.
func TestDegradedRenderIsNotCached(t *testing.T) {
	r := httptest.NewRequest("GET", "/p/", nil)
	r = cache.WithDegradedFlag(r)
	if cache.Degraded(r) {
		t.Fatal("flag set too early")
	}
	cache.MarkDegraded(r.Context())
	if !cache.Degraded(r) {
		t.Fatal("MarkDegraded did not stick")
	}
	cache.MarkDegraded(context.Background()) // no flag: must not panic
	_ = http.StatusOK
}

// A callback that was started but did not finish (it ran out of time, crashed or returned an
// error) leaves its output out of the page just like a skipped one.
func TestFailedCallMarksRenderDegraded(t *testing.T) {
	rt := newTestRuntime(t, Config{CallTimeout: 150 * time.Millisecond, MaxFailures: 10})
	loadPlugin(t, rt, "internal/plugins/testdata/probe", NewMemoryHost())
	hooks := rt.Hooks()

	r := cache.WithDegradedFlag(httptest.NewRequest(http.MethodGet, "/p/", nil))
	if got := hooks.ApplyFilters(r.Context(), "probe_echo", "v"); got != "v!" || cache.Degraded(r) {
		t.Fatalf("a finished call: %q degraded=%v", got, cache.Degraded(r))
	}
	for _, hook := range []string{"probe_loop", "probe_exit"} {
		r := cache.WithDegradedFlag(httptest.NewRequest(http.MethodGet, "/p/", nil))
		hooks.ApplyFilters(r.Context(), hook, "v")
		if !cache.Degraded(r) {
			t.Errorf("%s failed but the page may still be cached", hook)
		}
	}
}

// A callback that renders part of a page and always fails disables the plugin although its other
// callbacks work; one a visitor can make fail (REST, forms) is protected by those successes.
func TestRenderCallbackFailuresCountByThemselves(t *testing.T) {
	for _, tc := range []struct {
		typ, hook string
		disabled  bool
	}{
		{"shortcode", "broken", true},
		{"block", "probe/broken", true},
		{"filter", "the_content", true},
		{"rest", "/probe/v1/broken", false},
		{"filter", "preprocess_comment", false},
	} {
		t.Run(tc.typ+" "+tc.hook, func(t *testing.T) {
			rt := newTestRuntime(t, Config{MaxFailures: 3})
			p := loadPlugin(t, rt, "internal/plugins/testdata/probe", NewMemoryHost())
			for i := range 3 {
				if d, _ := p.Disabled(); d {
					t.Fatalf("disabled after %d failures", i)
				}
				if got := rt.Hooks().ApplyFilters(context.Background(), "probe_echo", "v"); got != "v!" {
					t.Fatalf("working callback: %q", got)
				}
				if _, err := p.call(context.Background(), &handleRequest{Plugin: "probe", Type: tc.typ, Hook: tc.hook, Callback: "missing"}); err == nil {
					t.Fatal("the broken callback did not fail")
				}
			}
			if d, reason := p.Disabled(); d != tc.disabled {
				t.Fatalf("disabled = %v (%s), want %v", d, reason, tc.disabled)
			}
		})
	}
}
