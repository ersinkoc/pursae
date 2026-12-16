package cache

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// EdgeConfig makes public pages cacheable on Cloudflare's edge. It is independent of ServerHint: a
// site may have nginx hints for the server next to it and Cloudflare in front of both.
//
// Cloudflare-CDN-Cache-Control is read by Cloudflare alone and not passed on, so the long edge
// lifetime never reaches browsers or another proxy that nothing purges.
type EdgeConfig struct {
	Enabled bool
	// MaxAge caps the edge copy's lifetime; 0 keeps the page for its remaining lifetime (use that
	// only when purges reach Cloudflare).
	MaxAge time.Duration
	// StaleIfError is how long after expiry Cloudflare may show the old page while the origin fails.
	StaleIfError time.Duration
	// TagPrefix is prepended to every Cache-Tag; it identifies the site within a Cloudflare zone.
	TagPrefix string
}

const (
	edgeHeader = "Cloudflare-CDN-Cache-Control"
	// edgeSharedMax bounds s-maxage in the ordinary Cache-Control, which other proxies read too.
	edgeSharedMax = 5 * time.Minute
	// edgeMaxTagBytes bounds the Cache-Tag header; a page with more tags is not kept on the edge,
	// because dropping tags would leave it stale.
	edgeMaxTagBytes = 16000
)

// EdgeTag is the Cache-Tag of an internal tag. Cloudflare accepts printable ASCII without spaces
// and commas; any other tag is replaced by its hash.
func EdgeTag(prefix, tag string) string {
	for i := 0; i < len(tag); i++ {
		if tag[i] <= ' ' || tag[i] > '~' || tag[i] == ',' {
			return prefix + "h-" + edgeHash(tag)
		}
	}
	return prefix + tag
}

// EdgeAllTag is on every page of the site: purging it empties the edge of pages but leaves images
// and scripts, and the other sites of the zone, alone.
func EdgeAllTag(prefix string) string { return prefix + "all" }

// EdgePathTag is on every variant (query string) of one path; PurgeURL purges it.
func EdgePathTag(prefix, escapedPath string) string {
	p := strings.TrimRight(escapedPath, "/")
	return prefix + "u-" + edgeHash(p)
}

func edgeHash(s string) string {
	sum := sha256.Sum256([]byte(s))
	return hex.EncodeToString(sum[:10])
}

// writeEdgeHints adds the Cloudflare headers of a cacheable public response.
func (c *Cache) writeEdgeHints(h http.Header, r *http.Request, remaining time.Duration, tags []string) {
	ec := c.cfg.Edge
	if !ec.Enabled {
		return
	}
	if ec.MaxAge > 0 {
		remaining = min(remaining, ec.MaxAge)
	}
	list := make([]string, 0, len(tags)+2)
	list = append(list, EdgeAllTag(ec.TagPrefix), EdgePathTag(ec.TagPrefix, r.URL.EscapedPath()))
	for _, t := range tags {
		list = append(list, EdgeTag(ec.TagPrefix, t))
	}
	tagHeader := strings.Join(list, ",")
	// The edge keeps one copy per URL, so separate mobile pages cannot be kept there.
	if c.cfg.CacheMobileSeparately || remaining < time.Second || len(tagHeader) > edgeMaxTagBytes {
		c.writeEdgeNoStore(h)
		return
	}
	v := "public, max-age=" + strconv.FormatInt(secs(remaining), 10)
	if ec.StaleIfError > 0 {
		v += ", stale-if-error=" + strconv.FormatInt(secs(ec.StaleIfError), 10)
	}
	h.Set(edgeHeader, v)
	h.Set("Cache-Tag", tagHeader)
	h.Set("Cache-Control", "public, s-maxage="+strconv.FormatInt(secs(min(remaining, edgeSharedMax)), 10)+", max-age=0")
	// The lifetimes above are what is left, not the full ones, so an Age would count twice (and
	// make a copy with a capped lifetime stale on arrival).
	h.Del("Age")
}

// writeEdgeNoStore tells Cloudflare not to keep this response.
func (c *Cache) writeEdgeNoStore(h http.Header) {
	if !c.cfg.Edge.Enabled {
		return
	}
	h.Set(edgeHeader, "no-store")
	h.Del("Cache-Tag")
	if h.Get("Cache-Control") == "" {
		h.Set("Cache-Control", "private, no-cache")
	}
}
