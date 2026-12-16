/**
 * Generates the native Web Builder library themes described in test/gen/sitethemes/*.ts (plan v2,
 * Faz 6): `npm run gen:themes` from builder/ rewrites library/themes/<slug>/ (web-builder/parts.json,
 * theme.json, demo/demo.json, templates/, assets/style.css, assets/fonts/, readme.md). The artwork
 * (demo/images) is rendered separately: `node test/gen/sitethemes/render-art.mjs`.
 *
 * Every section comes from the editor's own factories (createVariantSection, starterSections), so the
 * docs are exactly what the editor would write when the same designs are picked from the library.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { it } from 'vitest'
import { createSection, uid } from '@/builder/data'
import { starterSections } from '@/builder/dynamic/starters'
import { createVariantSection, currentVariant, kindVariants } from '@/builder/variants'
import type { DocState, Section } from '@/builder/types'
import type { Band, Block, MenuItem, SiteSpec } from './sitethemes/types'
import { SITE_THEMES } from './sitethemes'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const THEMES = path.join(REPO, 'library', 'themes')

/** The palette and background of a band. */
function tone(s: Section, spec: SiteSpec, band: Band) {
  const c = spec.colors
  const bg = { paper: c.paper, cream: c.cream, deep: c.deep, brand: spec.site.brand }[band]
  const palette: Section['style']['palette'] = band === 'brand' ? 'brand' : band === 'deep' || spec.dark ? 'dark' : 'light'
  // No titleColor: designs with a dark panel or an accent line read it in place of their own colour.
  s.style = { ...s.style, palette, bg }
}

/** A section from a block: the design's own sample, then the block's copy and band. */
export function sectionOf(spec: SiteSpec, b: Block): Section {
  const s = b.design ? createVariantSection(b.kind, b.design) : createSection(b.kind)
  if (b.name) s.name = b.name
  if (b.content) s.content = { ...s.content, ...b.content }
  // What the design does not show stays out of the package: the kind's extra fields this design does
  // not use, and the fields it hides, keep the library's sample text otherwise (choosing another design
  // in the editor fills its extras again). A hidden base field is emptied, an unused extra is dropped.
  const kv = kindVariants(b.kind)
  if (kv) {
    const v = currentVariant(s)
    const extras = new Set(kv.fields.map((f) => f.key))
    const used = new Set(v?.extras ?? [])
    const hidden = new Set<string>(v?.hide ?? [])
    for (const key of Object.keys(s.content)) {
      if (b.content && key in b.content) continue
      if (extras.has(key) && (!used.has(key) || hidden.has(key))) delete s.content[key]
      else if (hidden.has(key) && typeof s.content[key] === 'string') s.content[key] = ''
    }
  }
  if (b.items) s.items = b.items.map((i) => ({ id: uid('i'), title: i.title, text: i.text, ...(i.icon ? { icon: i.icon } : {}), ...(i.href ? { href: i.href } : {}), ...(i.image ? { image: i.image } : {}) }))
  // A design that brings its own palette (a dark glass grid…) keeps it unless the block names a band.
  if (b.band || !s.style.palette || s.style.palette === 'light') tone(s, spec, b.band ?? 'paper')
  if (b.align) s.style.align = b.align
  if (b.padding !== undefined) s.style.padding = b.padding
  return s
}

/**
 * Every page has one h1, and in the builder only a hero writes one: a page that does not start with a
 * hero opens with a plain one (the page's title and intro); a leading text block becomes that hero.
 */
export function headed(list: Block[], title: string, intro: string): Block[] {
  if (list.some((b) => b.kind === 'hero')) return list
  const [first, ...rest] = list
  const lead = first?.kind === 'text' ? first : undefined
  const c = lead?.content ?? {}
  const hero: Block = {
    kind: 'hero',
    design: 'minimal',
    band: lead?.band ?? 'paper',
    align: lead?.align,
    content: { eyebrow: '', title: String(c.title ?? title), accent: '', body: String(c.body ?? intro), primary: '', secondary: '' },
    items: [],
  }
  return [hero, ...(lead ? rest : list)]
}

function build(spec: SiteSpec) {
  const doc = (sections: Section[]): DocState => ({ site: { ...spec.site }, sections })
  const blocks = (list: Block[]) => doc(list.map((b) => sectionOf(spec, b)))
  const star = (id: Parameters<typeof starterSections>[0], type?: Parameters<typeof starterSections>[1]) =>
    starterSections(id, type).map((s) => (tone(s, spec, 'paper'), s))

  // The site layout (patch 0048): announcement and navigation, the page's slot, the footer.
  const head: Section[] = []
  if (spec.banner) head.push(sectionOf(spec, { band: 'deep', ...spec.banner }))
  const nav = sectionOf(spec, { band: 'paper', ...spec.nav })
  nav.content = { ...nav.content, menu: 'primary', logoSource: 'site', brand: spec.name, logo: spec.name.charAt(0) }
  nav.items = []
  nav.name = nav.name || 'Header'
  head.push(nav)
  const slot = createSection('slot')
  slot.name = 'Page content'
  const footer = sectionOf(spec, { band: 'deep', ...spec.footer })
  footer.content = { ...footer.content, menu: 'footer', logoSource: 'site', brand: spec.name, logo: spec.name.charAt(0) }
  footer.items = []
  footer.name = 'Footer'

  const tpl = (key: string, type: string, title: string, conditions: string[], d: DocState) => ({ key, type, title, conditions, priority: 0, doc: d })
  return {
    format: 'web-builder-theme',
    version: 1,
    templates: [
      tpl('layout', 'layout', 'Site layout', ['include/general'], doc([...head, slot, footer])),
      tpl('front-page', 'front-page', 'Front page', ['include/singular/front_page'], blocks(spec.front)),
      tpl('single-post', 'single-post', 'Single post', ['include/singular/post'], doc(star('single', 'single-post'))),
      tpl('single-page', 'single-page', 'Single page', ['include/singular/page'], doc(star('single', 'single-page'))),
      tpl('archive', 'archive', 'Archive', ['include/archive'], doc(star('archive'))),
      tpl('search-results', 'search-results', 'Search results', ['include/archive/search'], doc(star('search'))),
      tpl('error-404', 'error-404', '404 page', ['include/404'], blocks(headed(spec.notFound, 'Page not found', ''))),
    ],
    pages: spec.pages.map((p) => ({ key: p.key, slug: p.slug, title: p.title, doc: blocks(headed(p.blocks, p.title, p.intro)), page: { layout: 'site' } })),
  }
}

/* ---------- The classic side: used while the builder is off ---------- */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const para = (t: string, cls?: string) => `<!-- wp:paragraph${cls ? ` {"className":"${cls}"}` : ''} --><p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p><!-- /wp:paragraph -->`
const heading = (t: string, level = 2) => `<!-- wp:heading${level === 2 ? '' : ` {"level":${level}}`} --><h${level} class="wp-block-heading">${esc(t)}</h${level}><!-- /wp:heading -->`
const group = (inner: string, cls = 'gs-section') => `<!-- wp:group {"className":"${cls}","layout":{"type":"constrained"}} --><div class="wp-block-group ${cls}">${inner}</div><!-- /wp:group -->`
const image = (id: string, alt: string) => `<!-- wp:image {"id":{{media_id:${id}}},"sizeSlug":"large"} --><figure class="wp-block-image size-large"><img src="{{media:${id}}}" alt="${esc(alt)}" class="wp-image-{{media_id:${id}}}"/></figure><!-- /wp:image -->`

/** The first block's eyebrow/title/body of a list (the classic page's copy). */
function lead(list: Block[]) {
  const c = list[0]?.content ?? {}
  return { eyebrow: c.eyebrow ?? '', title: [c.title, c.accent].filter(Boolean).join(' '), body: c.body ?? '' }
}

/** Cards of the first block with items (the classic page's feature row). */
function cards(list: Block[]) {
  const b = list.find((x) => x.items?.length && (x.kind === 'features' || x.kind === 'steps'))
  if (!b?.items) return ''
  const row = b.items.map((i) => `<!-- wp:group {"className":"gs-feature","layout":{"type":"default"}} --><div class="wp-block-group gs-feature">${heading(i.title, 3)}${para(i.text)}</div><!-- /wp:group -->`).join('')
  return group(`${b.content?.title ? heading(b.content.title) : ''}<!-- wp:group {"layout":{"type":"default"}} --><div class="wp-block-group">${row}</div><!-- /wp:group -->`, 'gs-section gs-bg-cream')
}

function demo(spec: SiteSpec) {
  const alt = (id: string) => spec.media.find((m) => m.id === id)?.alt ?? ''
  const front = lead(spec.front)
  const home =
    group(`${front.eyebrow ? para(front.eyebrow, 'gs-eyebrow') : ''}${heading(front.title, 1)}${para(front.body)}`) +
    group(image('hero', alt('hero'))) +
    cards(spec.front)
  const pages = [
    { slug: 'home', title: 'Home', front_page: true, content: home },
    ...spec.pages.map((p) => {
      const l = lead(p.blocks)
      const body = group(`${l.eyebrow ? para(l.eyebrow, 'gs-eyebrow') : ''}${heading(p.title, 1)}${para(p.intro)}`) + (p.key === spec.pages[0]?.key ? group(image('about', alt('about'))) : '') + cards(p.blocks)
      return { slug: p.slug, title: p.title, content: body }
    }),
  ]
  const item = (m: MenuItem) => (m.page ? { title: m.title, page: spec.pages.find((p) => p.key === m.page)?.slug ?? m.page } : { title: m.title, url: m.url ?? '/' })
  return {
    version: 1,
    options: { blogname: spec.name, blogdescription: spec.tagline },
    media: spec.media.map((m) => ({ id: m.id, file: `demo/images/${spec.slug}-${m.id}.jpg`, alt: m.alt })),
    pages,
    menus: [
      { name: `${spec.name} menu`, location: 'primary', items: spec.menus.primary.map(item) },
      { name: `${spec.name} footer`, location: 'footer', items: spec.menus.footer.map(item) },
    ],
  }
}

const TEMPLATES: Record<string, (spec: SiteSpec) => string> = {
  header: () => `<!doctype html>
<html lang="en-US">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>{{.DocumentTitle}}</title>
{{.Head}}</head>
<body class="{{.BodyClass}}">
{{.BodyOpen}}<div id="page" class="site gs-fallback">
	<a class="skip-link screen-reader-text" href="#main">Skip to content</a>
	<header class="site-header">
		<p class="site-title"><a href="{{.HomeURL}}" rel="home">{{.SiteName}}</a></p>
		{{if has_nav_menu . "primary"}}<nav class="main-navigation" aria-label="Primary menu">{{nav_menu . "primary"}}</nav>{{end}}
	</header>
	<main id="main" class="site-main" tabindex="-1">
`,
  footer: () => `	</main>
	<footer class="site-footer">
		{{if has_nav_menu . "footer"}}<nav class="footer-navigation" aria-label="Footer menu">{{nav_menu . "footer"}}</nav>{{end}}
		<p class="site-info">&copy; {{.SiteName}}</p>
	</footer>
</div>
{{.Footer}}{{.AdminBar}}
</body>
</html>
`,
  index: () => `{{template "header" .}}
<div class="gs-wrap">
{{if .IsHomeHeader}}<h1 class="page-title">{{.PostsPageTitle}}</h1>{{end}}
{{range .Posts}}<article id="post-{{.ID}}" class="{{.Class}}"><h2 class="entry-title"><a href="{{.Permalink}}">{{.Title}}</a></h2>{{if .ShowExcerpt}}<div class="entry-summary">{{.Excerpt}}</div>{{end}}</article>
{{else}}{{template "content-none" .}}{{end}}
{{.Pagination}}
</div>
{{template "footer" .}}
`,
  page: () => `{{template "header" .}}
{{with .Post}}<article id="post-{{.ID}}" class="{{.Class}} gs-wrap">
	<h1 class="entry-title">{{.Title}}</h1>
	<div class="entry-content">{{.Content}}</div>
</article>{{end}}
{{template "footer" .}}
`,
  single: () => `{{template "header" .}}
{{with .Post}}<article id="post-{{.ID}}" class="{{.Class}} gs-wrap">
	<h1 class="entry-title">{{.Title}}</h1>
	<div class="entry-content">{{.Content}}</div>
</article>{{end}}
{{template "footer" .}}
`,
  '404': () => `{{template "header" .}}
<section class="gs-wrap error-404 not-found">
	<h1 class="page-title">Page not found</h1>
	<p>The page you were looking for has moved or never existed.</p>
	{{template "searchform" .}}
</section>
{{template "footer" .}}
`,
  'content-none': () => `<section class="no-results not-found">
	<h2 class="page-title">Nothing found</h2>
	{{template "searchform" .}}
</section>
`,
  searchform: () => `<form role="search" method="get" class="search-form" action="{{.SearchAction}}">{{.SearchHidden}}
	<label><span class="screen-reader-text">Search for:</span>
	<input type="search" class="search-field" placeholder="Search&hellip;" value="{{.SearchQuery}}" name="s" /></label>
	<button type="submit" class="search-submit">Search</button>
</form>
`,
}

function stylesheet(spec: SiteSpec) {
  const c = spec.colors
  const h = spec.fonts.heading
  const b = spec.fonts.body
  return `/* ${spec.name}: a Pursae library theme. The site is designed with Pursae Web Builder (web-builder/parts.json);
   these styles dress the plain templates used while the builder is off. */
@font-face { font-family: "${h.family}"; src: url("fonts/${h.file}") format("woff2"); font-weight: ${h.weight}; font-style: normal; font-display: swap; }
${b.file !== h.file ? `@font-face { font-family: "${b.family}"; src: url("fonts/${b.file}") format("woff2"); font-weight: ${b.weight}; font-style: normal; font-display: swap; }\n` : ''}
:root {
	--gs-primary: ${c.ink};
	--gs-accent: ${spec.site.brand};
	--gs-text: ${c.text};
	--gs-paper: ${c.paper};
	--gs-cream: ${c.cream};
	--gs-deep: ${c.deep};
	--gs-muted: ${c.muted};
	--gs-line: ${c.line};
}

body { margin: 0; -webkit-font-smoothing: antialiased; background: var(--gs-paper); color: var(--gs-text);
	font-family: "${b.family}", system-ui, sans-serif; font-size: 16px; line-height: 1.65; }
a { color: var(--gs-accent); }
a:hover, a:focus { color: var(--gs-primary); }
h1, h2, h3, h4 { color: var(--gs-primary); font-family: "${h.family}", Georgia, serif; font-weight: ${spec.site.headingWeight ?? 600}; line-height: 1.15; margin: 0 0 .5em; }
h1 { font-size: clamp(36px, 6vw, 60px); letter-spacing: -0.02em; }
h2 { font-size: clamp(26px, 4vw, 38px); letter-spacing: -0.01em; }
h3 { font-size: 20px; }
img { max-width: 100%; height: auto; }
.screen-reader-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.skip-link:focus { position: static; width: auto; height: auto; clip: auto; padding: 8px 12px; }

.gs-fallback .site-header { display: flex; flex-wrap: wrap; gap: 16px 28px; align-items: center; padding: 18px 24px; border-bottom: 1px solid var(--gs-line); background: var(--gs-paper); }
.gs-fallback .site-title { margin: 0 auto 0 0; font-family: "${h.family}", Georgia, serif; font-weight: ${spec.site.headingWeight ?? 600}; font-size: 26px; }
.gs-fallback .site-title a { color: var(--gs-primary); text-decoration: none; }
.main-navigation ul, .footer-navigation ul { display: flex; flex-wrap: wrap; gap: 6px 22px; list-style: none; margin: 0; padding: 0; }
.main-navigation a, .footer-navigation a { color: var(--gs-primary); text-decoration: none; font-weight: 600; }
.main-navigation a:hover, .footer-navigation a:hover { color: var(--gs-accent); }
.footer-navigation a { color: var(--gs-paper); }
.gs-fallback .gs-wrap { max-width: 1180px; margin: 0 auto; padding: 32px 24px; }
.gs-fallback .site-footer { background: var(--gs-deep); color: var(--gs-paper); padding: 40px 24px; font-size: 14px; }
.gs-fallback .site-footer > * { max-width: 1180px; margin-inline: auto; }

.entry-content > * { margin-block: 0 24px; }
.entry-content .gs-section { padding: 56px 24px; }
.entry-content .gs-section > * { max-width: 1180px; margin-inline: auto; }
.gs-bg-cream { background: var(--gs-cream); }
.gs-eyebrow { font-size: 12px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--gs-accent); }
.wp-block-group:has(> .gs-feature) { display: flex; flex-wrap: wrap; gap: 16px 32px; align-items: flex-start; }
.gs-feature { flex: 1 1 220px; }
.gs-feature h3 { margin-bottom: 4px; }
.gs-feature p { margin: 0; color: var(--gs-muted); }
.wp-block-image img { border-radius: 12px; }

.search-form { display: flex; gap: 8px; }
.search-field { flex: 1; padding: 10px 14px; border: 1px solid var(--gs-line); border-radius: 8px; font: inherit; }
.search-submit, .wp-block-button__link { padding: 10px 20px; border: 0; border-radius: 999px; background: var(--gs-accent); color: #fff; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; }
.page-numbers { display: inline-block; padding: 6px 12px; }
`
}

function manifest(spec: SiteSpec) {
  return {
    slug: spec.slug,
    name: spec.name,
    version: spec.version,
    description: spec.description,
    author: 'Pursae',
    author_url: 'https://github.com/pursae',
    theme_url: `https://github.com/pursae/pursae/tree/main/library/themes/${spec.slug}`,
    tags: spec.tags,
    requires_core: '0.1.0',
    screenshot: 'assets/screenshot.png',
    category: spec.category,
    style: spec.style,
    demo: 'demo/demo.json',
    web_builder: 'web-builder/parts.json',
    menu_locations: [
      { id: 'primary', name: 'Primary Menu' },
      { id: 'footer', name: 'Footer Menu' },
    ],
    styles: [{ handle: `${spec.slug}-style`, src: 'assets/style.css', deps: [], media: 'all' }],
    preload_fonts: [`assets/fonts/${spec.fonts.heading.file}`],
    palette: [
      { name: 'Ink', slug: 'primary', color: spec.colors.ink },
      { name: 'Accent', slug: 'accent', color: spec.site.brand },
      { name: 'Text', slug: 'text', color: spec.colors.text },
      { name: 'Paper', slug: 'paper', color: spec.colors.paper },
      { name: 'Band', slug: 'cream', color: spec.colors.cream },
      { name: 'Deep', slug: 'deep', color: spec.colors.deep },
    ],
    supports: {
      'post-thumbnails': true,
      'title-tag': true,
      'align-wide': true,
      'responsive-embeds': true,
      html5: ['search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'script', 'style'],
    },
  }
}

const MARK = 'original illustrations made for this theme'

function readme(spec: SiteSpec) {
  const fams = [...new Set([spec.fonts.heading.family, spec.fonts.body.family])].join(' and ')
  return `# ${spec.name}

${spec.description}

**Designed with Pursae Web Builder.** Import it from the builder's theme library: one site layout (the
header and the footer around every page), the front page, post, page, archive, search and 404 templates,
and the demo pages, all editable in the builder. While the builder is off, the plain templates (templates/)
and assets/style.css show the same content in the theme's colours and type.

${spec.readme}

Fonts: ${fams} (SIL Open Font License), self-hosted. Artwork: ${MARK},
dedicated to the public domain (CC0).
`
}

/** The library theme that already ships a font file (fonts are copied, never downloaded). */
function fontSource(file: string): string {
  for (const dir of fs.readdirSync(THEMES)) {
    const p = path.join(THEMES, dir, 'assets', 'fonts', file)
    if (fs.existsSync(p)) return p
  }
  throw new Error(`no library theme ships assets/fonts/${file}`)
}

/**
 * Copy the design's sample left in place would ship as the theme's own: remote photos (the samples
 * point at Unsplash), and the library's placeholder sentences. Every media token must name an image
 * of the theme.
 */
const PLACEHOLDERS = ['images.unsplash.com', 'Customer name', 'Job title, company', 'A clear headline', 'Your site', 'Lorem ipsum', 'example.com']

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = parseInt(hex.replace('#', ''), 16)
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
      const x = v / 255
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
  }
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/**
 * The palette must read (WCAG AA for body text, 4.5:1): the theme's text colours on its paper and band,
 * white button text on the brand colour. Dark themes put their light text on the same pairs.
 */
function checkPalette(spec: SiteSpec) {
  const c = spec.colors
  const pairs: [string, string, string, number][] = [
    ['ink', c.ink, 'paper', 7],
    ['text', c.text, 'paper', 4.5],
    ['muted', c.muted, 'paper', 4.5],
    ['text', c.text, 'cream', 4.5],
    ['muted', c.muted, 'cream', 4.5],
    ['#ffffff', '#ffffff', 'brand', 4.5],
  ]
  // Eyebrows, links and accent lines are written in the brand colour on the light bands.
  if (!spec.dark) pairs.push(['brand', spec.site.brand, 'paper', 4.5], ['brand', spec.site.brand, 'cream', 4.5])
  // The builder's palettes (data.ts › palette): grey secondary text on the light bands, 82% white on the
  // brand band, light grey on the dark one.
  const over = (hex: string, a: number, on: string) => {
    const [f, b] = [hex, on].map((h) => parseInt(h.replace('#', ''), 16))
    const ch = (sh: number) => Math.round(((f >> sh) & 255) * a + ((b >> sh) & 255) * (1 - a))
    return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('')
  }
  pairs.push(['white 82%', over('#ffffff', 0.82, spec.site.brand), 'brand', 4.5], ['#9ca1ab', '#9ca1ab', 'deep', 4.5])
  if (!spec.dark) pairs.push(['#5b616c', '#5b616c', 'paper', 4.5], ['#5b616c', '#5b616c', 'cream', 4.5])
  const bg: Record<string, string> = { paper: c.paper, cream: c.cream, brand: spec.site.brand, deep: c.deep }
  const bad = pairs
    .map(([name, fg, on, min]) => ({ name, on, min, r: contrast(fg, bg[on]) }))
    .filter((p) => p.r < p.min)
    .map((p) => `${p.name} on ${p.on} ${p.r.toFixed(2)}:1 (needs ${p.min}:1)`)
  if (bad.length) throw new Error(`${spec.slug}: colours too close: ${bad.join('; ')}`)
}

function check(spec: SiteSpec, parts: string) {
  checkPalette(spec)
  for (const p of PLACEHOLDERS) if (parts.includes(p)) throw new Error(`${spec.slug}: the parts still contain the sample text ${JSON.stringify(p)}; set that field in the spec`)
  for (const m of parts.matchAll(/\{\{media:([a-z0-9-]+)\}\}/g)) if (!spec.media.some((x) => x.id === m[1])) throw new Error(`${spec.slug}: {{media:${m[1]}}} is not in media`)
  for (const m of spec.media) if (!fs.existsSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'sitethemes', 'art', spec.slug, `${m.id}.svg`))) throw new Error(`${spec.slug}: no art/${spec.slug}/${m.id}.svg`)
}

function write(spec: SiteSpec) {
  const dir = path.join(THEMES, spec.slug)
  // A slug of a theme the repository already ships (the older library themes) would be overwritten.
  // This generator's own themes say so in their readme (MARK); any other tracked folder is someone else's.
  const tracked = execFileSync('git', ['ls-files', '--', dir], { cwd: THEMES, encoding: 'utf8' }).trim()
  const ours = fs.existsSync(path.join(dir, 'readme.md')) && fs.readFileSync(path.join(dir, 'readme.md'), 'utf8').includes(MARK)
  if (tracked && !ours) throw new Error(`${spec.slug}: library/themes/${spec.slug} is a theme the repository already has; pick another slug`)
  const put = (rel: string, body: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    fs.writeFileSync(path.join(dir, rel), body)
  }
  const parts = JSON.stringify(build(spec), null, 1) + '\n'
  check(spec, parts)
  put('web-builder/parts.json', parts)
  put('theme.json', JSON.stringify(manifest(spec), null, 2) + '\n')
  put('demo/demo.json', JSON.stringify(demo(spec), null, 1) + '\n')
  for (const [name, f] of Object.entries(TEMPLATES)) put(`templates/${name}.html`, f(spec))
  put('assets/style.css', stylesheet(spec))
  put('readme.md', readme(spec))
  for (const f of new Set([spec.fonts.heading.file, spec.fonts.body.file])) {
    const to = path.join(dir, 'assets', 'fonts', f)
    if (!fs.existsSync(to)) {
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.copyFileSync(fontSource(f), to)
    }
  }
}

// SITE_THEME=<slug> writes that one theme only.
it('writes the native library themes', () => {
  const only = process.env.SITE_THEME
  const list = only ? SITE_THEMES.filter((s) => s.slug === only) : SITE_THEMES
  if (only && !list.length) throw new Error(`no theme spec with the slug ${only}`)
  // Ids come from Math.random: seed it from the slug so a theme regenerates to the same file.
  const random = Math.random
  try {
    for (const spec of list) {
      let h = 2166136261
      for (const ch of spec.slug) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
      let t = h >>> 0
      Math.random = () => {
        t = (t + 0x6d2b79f5) >>> 0
        let r = Math.imul(t ^ (t >>> 15), 1 | t)
        r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296
      }
      write(spec)
    }
  } finally {
    Math.random = random
  }
})
