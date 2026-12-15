package server

import (
	"context"
	"log/slog"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// The Cloudflare tab (web/admin/templates/pages/cache-cloudflare.html). Its picture of the site is
// live: the browser asks the home page like a visitor without cookies and reads from the answer's
// headers who answered (cache-cloudflare.js); the rest comes from cfStatus.

type cfScreenData struct {
	Mode      string
	TTLMin    int
	Stale     bool
	Lock      bool
	Via       bool // this very request came through Cloudflare
	HasToken  bool
	Zone      string
	Host      string
	LocalHost bool
	Expr      string
	CacheOff  bool
	Mobile    bool
	CSP       bool
}

func (s *Server) cfScreen(c *gin.Context) *cfScreenData {
	s.cfRefreshRanges()
	host := s.cfHost()
	d := &cfScreenData{Mode: s.cfMode(), TTLMin: max(cfTTL(s.settings.Int("wpgo_cf_ttl"))/60, 1), Stale: s.settings.Bool("wpgo_cf_stale"),
		Lock: s.settings.Bool("wpgo_cf_lock"), Via: cfVisitOf(c.Request) != nil, HasToken: s.settings.String("wpgo_cf_token") != "",
		Host: host, LocalHost: cfLocalHost(host), Expr: s.cfCurrentExpression(), CacheOff: !s.settings.Bool("wpgo_cache_serve"),
		Mobile: s.settings.Bool("wpgo_cache_mobile"), CSP: s.cspMode() == cspModeEnforce}
	if d.Mode == cfModeAPI {
		d.Zone = s.cfLoadState().ZoneName
	}
	return d
}

// cfLocalHost reports a host Cloudflare cannot stand in front of.
func cfLocalHost(h string) bool {
	return !strings.Contains(h, ".") || strings.HasSuffix(h, ".localhost") || strings.HasSuffix(h, ".local") || strings.HasSuffix(h, ".test") ||
		strings.Trim(h, "0123456789.") == "" || strings.Contains(h, ":")
}

// cfSave stores the tab's form.
func (s *Server) cfSave(c *gin.Context) {
	if !s.checkNonce(c, cfPage+"-options") {
		s.denyNonce(c)
		return
	}
	back := "/wp-admin/admin?page=" + cfPage
	fail := func(msg string) { c.Redirect(http.StatusFound, back+"&wpgo-cache-err="+url.QueryEscape(msg)) }
	mode := c.PostForm("wpgo_cf_mode")
	switch mode {
	case cfModeOff, cfModeProxy, cfModeManual, cfModeAPI:
	default:
		fail("Choose how Cloudflare is used.")
		return
	}
	old := s.cfMode()
	ctx, cancel := context.WithTimeout(context.WithoutCancel(c.Request.Context()), time.Minute)
	defer cancel()
	values := map[string]any{"wpgo_cf_mode": mode, "wpgo_cf_stale": c.PostForm("wpgo_cf_stale") == "1"}
	if n, err := strconv.Atoi(strings.TrimSpace(c.PostForm("wpgo_cf_ttl_min"))); err == nil {
		values["wpgo_cf_ttl"] = cfTTL(min(max(n, 1), 1440) * 60)
	}
	lock := mode != cfModeOff && c.PostForm("wpgo_cf_lock") == "1"
	if lock && !s.settings.Bool("wpgo_cf_lock") && cfVisitOf(c.Request) == nil {
		// Turning it on from a connection that bypasses Cloudflare would lock this administrator out. The
		// visit is only recognised while a mode is on, hence "save the mode first".
		if old != cfModeOff || s.cfResolve(c.Request) == nil {
			fail("The server lock was not turned on: you are not connected through Cloudflare yet. Turn on the orange cloud, open this screen through your domain and try again.")
			return
		}
	}
	values["wpgo_cf_lock"] = lock

	oldToken, st := s.settings.String("wpgo_cf_token"), s.cfLoadState()
	typed := strings.TrimSpace(c.PostForm("wpgo_cf_token"))
	if mode == cfModeAPI {
		token := typed
		if token == "" {
			token = s.revealSecret(oldToken)
		}
		if token == "" {
			fail("Paste a Cloudflare API token to use automatic mode.")
			return
		}
		if s.cfHost() == "" || cfLocalHost(s.cfHost()) {
			fail("Automatic mode needs a public domain: this site's address is " + s.cfHost() + ".")
			return
		}
		next, err := s.cfConnect(ctx, token)
		if err != nil {
			fail(err.Error())
			return
		}
		if err := s.cfSaveState(ctx, next); err != nil {
			c.String(http.StatusInternalServerError, internalError(c, err))
			return
		}
		values["wpgo_cf_token"] = s.sealSecret(token)
		s.rt.cf.note(nil)
	} else if c.PostForm("forget_token") == "1" {
		values["wpgo_cf_token"] = ""
	}
	var left error
	if old == cfModeAPI && mode != cfModeAPI {
		// Empty Cloudflare first: without the API nothing else would remove the long-lived copies.
		left = s.cfPurgeTagsNow(ctx, []string{cfTagPrefix(st.Host) + "all"})
		if err := cfRemoveRule(ctx, s.revealSecret(oldToken), st); err != nil {
			left = err
		}
		if left == nil {
			values["wpgo_cf_state"] = ""
		}
	}
	if err := s.settings.Set(ctx, values); err != nil {
		c.String(http.StatusInternalServerError, internalError(c, err))
		return
	}
	if mode != old {
		s.cfSeen.reset()
	}
	s.configureCache()
	if left != nil {
		slog.Warn("cloudflare: leaving automatic mode", "err", left)
		fail("Saved, but Cloudflare could not be cleaned up: remove the rule that starts with “Pursae:” and purge the cache in Cloudflare's dashboard. " + left.Error())
		return
	}
	c.Redirect(http.StatusFound, back+"&settings-updated=true")
}

// cfStatus is the JSON the live picture polls.
func (s *Server) cfStatus(c *gin.Context) {
	via, direct := s.cfSeen.lastMinute(time.Now().Unix())
	out := map[string]any{"mode": s.cfMode(), "via": via, "direct": direct, "me": cfVisitOf(c.Request) != nil}
	if cc := s.currentCache(); cc != nil {
		st := cc.Stats()
		out["pages"], out["hit_ratio"] = st.Entries, st.HitRatio
	}
	q := &s.rt.cf
	q.mu.Lock()
	out["purge_pending"], out["error"] = len(q.tags) > 0 || q.running, q.lastErr
	if !q.lastAt.IsZero() {
		out["purged_ago"] = int(time.Since(q.lastAt) / time.Second)
	}
	q.mu.Unlock()
	if e := s.cfEdge(c.Request.Context()); e != nil {
		out["edge"] = e
	}
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, out)
}

// cfRESTStatus is the Cloudflare part of GET /pursae/v1/cache.
func (s *Server) cfRESTStatus() map[string]any {
	q := &s.rt.cf
	q.mu.Lock()
	defer q.mu.Unlock()
	return map[string]any{"mode": s.cfMode(), "lock": s.settings.Bool("wpgo_cf_lock"), "purge_pending": len(q.tags) > 0, "error": q.lastErr}
}
