package cache

import (
	"context"
	"net/http"
	"sync"
	"sync/atomic"
	"time"
)

const (
	// failedTTL is how long a page is kept whose plugin keeps failing: long enough that visitors do
	// not render it over and over, short enough that it is complete soon after the plugin recovers.
	failedTTL = 30 * time.Second
	// failedWindow is how long a failed render is remembered: another one of the same page within it
	// means the plugin keeps failing.
	failedWindow = 5 * time.Minute
	// maxFailedPages bounds the pages remembered by failedPages.
	maxFailedPages = 1024
)

type degradedKey struct{}

// renderState is what went wrong while a request's page rendered.
type renderState struct {
	degraded atomic.Bool // MarkDegraded
	failed   atomic.Bool // MarkFailed
}

func stateOf(ctx context.Context) *renderState {
	st, _ := ctx.Value(degradedKey{}).(*renderState)
	return st
}

// WithDegradedFlag returns a request whose context carries a "degraded render" flag. A
// component that had to leave out part of the page (a plugin callback skipped because its
// instance was busy) calls MarkDegraded; the cache then does not store that response, so one
// incomplete render is never served to every later visitor.
func WithDegradedFlag(r *http.Request) *http.Request {
	if stateOf(r.Context()) != nil {
		return r
	}
	return r.WithContext(context.WithValue(r.Context(), degradedKey{}, new(renderState)))
}

// MarkDegraded flags the request owning ctx as incompletely rendered (no-op without a flag): the
// next render is expected to be complete, so this one is never stored.
func MarkDegraded(ctx context.Context) {
	if st := stateOf(ctx); st != nil {
		st.degraded.Store(true)
	}
}

// MarkFailed flags the request owning ctx as rendered without the output of a component that failed
// by itself (no-op without a flag). Such a page is not stored either, unless its previous render
// failed too: then it is kept for failedTTL, so a plugin that always fails does not make every
// visitor render the page.
func MarkFailed(ctx context.Context) {
	if st := stateOf(ctx); st != nil {
		st.failed.Store(true)
	}
}

// Degraded reports whether the render may be incomplete: MarkDegraded or MarkFailed was called for
// the request, or the request was cancelled (the visitor left), which also cuts off the database
// queries and plugin calls of the page without each of them reporting it.
func Degraded(r *http.Request) bool { return interrupted(r) || renderFailed(r) }

// interrupted reports whether the render is incomplete for a reason that says nothing about the
// next one: it must never be stored.
func interrupted(r *http.Request) bool {
	if r.Context().Err() != nil {
		return true
	}
	st := stateOf(r.Context())
	return st != nil && st.degraded.Load()
}

func renderFailed(r *http.Request) bool {
	st := stateOf(r.Context())
	return st != nil && st.failed.Load()
}

// failedPages remembers when the last render of a page failed, by cache key.
type failedPages struct {
	mu sync.Mutex
	m  map[string]time.Time
}

// fail records a failed render and reports whether the page's previous one failed too.
func (f *failedPages) fail(key string, now time.Time) (again bool) {
	f.mu.Lock()
	defer f.mu.Unlock()
	at, known := f.m[key]
	if !known && len(f.m) >= maxFailedPages {
		for k, t := range f.m {
			if now.Sub(t) >= failedWindow {
				delete(f.m, k)
			}
		}
		if len(f.m) >= maxFailedPages {
			clear(f.m)
		}
	}
	if f.m == nil {
		f.m = make(map[string]time.Time)
	}
	f.m[key] = now
	return known && now.Sub(at) < failedWindow
}

// ok forgets a page that rendered completely.
func (f *failedPages) ok(key string) {
	f.mu.Lock()
	delete(f.m, key)
	f.mu.Unlock()
}
