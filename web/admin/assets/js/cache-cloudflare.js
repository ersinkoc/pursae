/* Pursae Cache › Cloudflare: the live picture (pages/cache-cloudflare.html).
   Asks the home page without cookies, as a new visitor would, and reads from the answer's headers who
   answered: cf-cache-status (Cloudflare), x-wpgo-cache (Pursae Cache), or neither (built just now). */
(function () {
	'use strict';
	var root = document.getElementById('cfx');
	if (!root) return;
	var live = root.querySelector('.cfx-live'), saved = root.dataset.mode, chosen = saved;
	var history = [], last = null, timer = 0, misses = 0;
	var still = window.matchMedia('(prefers-reduced-motion: reduce)');
	var lang = document.documentElement.lang || undefined;
	var LOCAL = /^(localhost|\[?::1\]?|[\d.]+)$|\.(local|localhost|test)$/;

	function all(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
	function when(name, on) { all('[data-when="' + name + '"]').forEach(function (e) { e.hidden = !on; }); }
	function fig(name, text) { all('[data-fig="' + name + '"]').forEach(function (e) { e.textContent = text; }); }
	function box(name, on) { all('[data-figbox="' + name + '"]').forEach(function (e) { e.hidden = !on; }); }
	function say(name) { all('[data-say]').forEach(function (e) { e.hidden = e.dataset.say !== name; }); }
	function num(n, o) { try { return new Intl.NumberFormat(lang, o).format(n); } catch (e) { return String(n); } }
	function bytes(n) {
		var u = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'], i = 0;
		while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
		return num(n, { style: 'unit', unit: u[i], unitDisplay: 'short', maximumFractionDigits: n < 10 && i ? 1 : 0 });
	}
	function ago(s) {
		var u = 'second', n = s;
		if (n >= 86400) { n = Math.round(n / 86400); u = 'day'; } else if (n >= 3600) { n = Math.round(n / 3600); u = 'hour'; } else if (n >= 60) { n = Math.round(n / 60); u = 'minute'; }
		try { return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-n, u); } catch (e) { return n + ' ' + u; }
	}

	/* Cloudflare names its locations by airport; the frequent ones get their city. */
	var PLACES = { IST: 'İstanbul', ESB: 'Ankara', ADB: 'İzmir', FRA: 'Frankfurt', AMS: 'Amsterdam', LHR: 'London', MAN: 'Manchester', CDG: 'Paris', MRS: 'Marseille',
		MUC: 'München', DUS: 'Düsseldorf', TXL: 'Berlin', HAM: 'Hamburg', VIE: 'Wien', ZRH: 'Zürich', MXP: 'Milano', FCO: 'Roma', MAD: 'Madrid', BCN: 'Barcelona', LIS: 'Lisboa',
		WAW: 'Warszawa', PRG: 'Praha', BUD: 'Budapest', OTP: 'București', SOF: 'Sofia', ATH: 'Athina', ARN: 'Stockholm', CPH: 'København', OSL: 'Oslo', HEL: 'Helsinki', DUB: 'Dublin',
		BRU: 'Bruxelles', KBP: 'Kyiv', TLV: 'Tel Aviv', DXB: 'Dubai', DOH: 'Doha', JED: 'Jeddah', RUH: 'Riyadh', CAI: 'Cairo', JNB: 'Johannesburg', BOM: 'Mumbai', DEL: 'Delhi',
		SIN: 'Singapore', HKG: 'Hong Kong', NRT: 'Tokyo', KIX: 'Osaka', ICN: 'Seoul', SYD: 'Sydney', MEL: 'Melbourne', EWR: 'New York', IAD: 'Washington', BOS: 'Boston', ATL: 'Atlanta',
		MIA: 'Miami', ORD: 'Chicago', DFW: 'Dallas', DEN: 'Denver', LAX: 'Los Angeles', SJC: 'San Jose', SEA: 'Seattle', YYZ: 'Toronto', YUL: 'Montréal', MEX: 'México', GRU: 'São Paulo', EZE: 'Buenos Aires' };

	/* The picture ------------------------------------------------------------------------------ */
	var STOPS = ['visitor', 'edge', 'memory', 'server'];
	function draw(mode, answer) {
		live.dataset.show = mode;
		live.dataset.answer = answer || '';
		when('cf-off', mode === 'off');
		when('cf-assets', mode === 'proxy');
		when('cf-pages', mode === 'manual' || mode === 'api');
		var end = STOPS.indexOf(answer);
		STOPS.forEach(function (name, i) {
			var el = root.querySelector('[data-stop="' + name + '"]');
			el.classList.toggle('is-answer', i > 0 && i === end);
			el.classList.toggle('is-passed', i > 0 && i < end && !(name === 'edge' && mode === 'off'));
		});
		all('[data-road]').forEach(function (r) { r.classList.toggle('is-used', +r.dataset.road <= end); });
	}
	/* One dot travels to the stop that answered and back. */
	function travel(end) {
		if (still.matches || !Element.prototype.animate) return;
		var roads = all('[data-road]').slice(0, end), step = 320;
		var column = getComputedStyle(root.querySelector('.cfx-map')).flexDirection === 'column';
		roads.forEach(function (r, i) {
			var dot = r.firstElementChild, far = column ? 'translateY(' + (r.clientHeight - 8) + 'px)' : 'translateX(' + (r.clientWidth - 8) + 'px)';
			if (!column && document.documentElement.dir === 'rtl') far = far.replace('(', '(-');
			dot.getAnimations().forEach(function (a) { a.cancel(); });
			dot.animate([{ transform: 'none', opacity: 1 }, { transform: far, opacity: 1 }], { duration: step, delay: i * step, easing: 'ease-in-out' });
			dot.animate([{ transform: far, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: step, delay: (2 * roads.length - 1 - i) * step + 200, easing: 'ease-in-out' });
		});
	}
	function dots() {
		var box = root.querySelector('[data-dots]');
		box.textContent = '';
		history.forEach(function (h) { var i = document.createElement('i'); i.dataset.k = h; box.appendChild(i); });
		root.querySelector('.cfx-history').hidden = !history.length || chosen !== saved;
	}

	/* Live ------------------------------------------------------------------------------------- */
	function show() {
		if (chosen !== saved) return;
		if (!last) { draw(saved, ''); say('wait'); return; }
		draw(saved === 'off' && last.cf ? 'proxy' : saved, last.answer);
		say(last.say);
		fig('time', last.ms === null ? ' ' : num(last.ms, { style: 'unit', unit: 'millisecond', unitDisplay: 'short' }));
		all('[data-fig="place"]').forEach(function (e) { e.hidden = !last.place; });
		fig('place', last.place || '');
		dots();
	}
	function probe() {
		var start = performance.now();
		return fetch(root.dataset.home, { credentials: 'omit', cache: 'no-store', redirect: 'follow' }).then(function (r) {
			var ms = Math.round(performance.now() - start), h = r.headers, ray = h.get('cf-ray') || '';
			if (r.body && r.body.cancel) r.body.cancel().catch(function () {});
			var state = (h.get('cf-cache-status') || '').toUpperCase(), cf = !!ray;
			var edge = cf && /^(HIT|STALE|UPDATING|REVALIDATED)$/.test(state);
			var answer = edge ? 'edge' : h.get('x-wpgo-cache') === 'hit' ? 'memory' : 'server', text;
			if (!r.ok && !edge) text = 'fail';
			else if (edge) text = 'edge';
			else if (saved === 'off') text = 'off-' + answer;
			else if (!cf) text = LOCAL.test(location.hostname) ? 'local' : 'noproxy';
			else if (saved === 'proxy') text = 'proxy';
			else if (state === 'DYNAMIC' || state === 'BYPASS' || state === '' || misses >= 3) text = 'norule';
			else text = 'miss';
			misses = cf && state === 'MISS' ? misses + 1 : 0;
			var code = ray.split('-')[1] || '';
			last = { answer: answer, say: text, ms: ms, cf: cf, place: PLACES[code] || code };
			history.push(answer);
			history = history.slice(-24);
			show();
			if (chosen === saved) travel(STOPS.indexOf(answer));
		}).catch(function () { last = { answer: '', say: 'fail', ms: null, cf: false, place: '' }; show(); });
	}
	function status() {
		return fetch(root.dataset.status, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) {
			fig('reqs', num(d.via + d.direct));
			fig('direct', num(d.direct));
			box('direct', d.mode !== 'off');
			fig('pages', num(d.pages || 0));
			var e = d.edge;
			box('edge', !!(e && e.requests));
			box('saved', !!(e && e.requests));
			if (e && e.requests) { fig('edge', num(e.cached / e.requests, { style: 'percent', maximumFractionDigits: 0 })); fig('saved', bytes(e.saved_bytes)); }
			box('purge', d.mode === 'api' && (d.purge_pending || d.purged_ago !== undefined));
			when('purge-wait', d.purge_pending);
			fig('purge', d.purge_pending || d.purged_ago === undefined ? '' : ago(d.purged_ago));
			root.querySelector('[data-problem]').hidden = !d.error;
			fig('error', d.error || '');
		}).catch(function () {});
	}
	var ticks = 0;
	function tick() {
		clearTimeout(timer);
		if (document.hidden) return;
		var jobs = [status()];
		if (ticks++ % 2 === 0) jobs.push(probe());
		Promise.all(jobs).then(function () { clearTimeout(timer); timer = setTimeout(tick, 5000); });
	}
	document.addEventListener('visibilitychange', tick);

	/* Choosing a mode shows what it would look like ----------------------------------------------- */
	var EXPECT = { off: 'memory', proxy: 'memory', manual: 'edge', api: 'edge' };
	function choose() {
		var r = root.querySelector('input[name="wpgo_cf_mode"]:checked');
		chosen = r ? r.value : saved;
		all('[data-for]').forEach(function (p) { p.hidden = p.dataset.for.split(' ').indexOf(chosen) < 0; });
		var preview = chosen !== saved;
		when('live', !preview);
		when('preview', preview);
		dots();
		if (!preview) { show(); return; }
		fig('time', ' ');
		all('[data-fig="place"]').forEach(function (e) { e.hidden = true; });
		draw(chosen, EXPECT[chosen]);
		say('pre-' + chosen);
		travel(STOPS.indexOf(EXPECT[chosen]));
	}
	root.addEventListener('change', function (e) { if (e.target.name === 'wpgo_cf_mode') choose(); });
	root.addEventListener('click', function (e) {
		var b = e.target.closest('[data-copy]');
		if (!b) return;
		var t = document.getElementById(b.dataset.copy), done = function () { when('copy', false); when('copied', true); setTimeout(function () { when('copy', true); when('copied', false); }, 2000); };
		t.select();
		if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, function () {}); else if (document.execCommand('copy')) done();
	});
	choose();
	tick();
})();
