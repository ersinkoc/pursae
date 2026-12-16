/**
 * The quality gate of the library themes, on a live local site: imports each theme ("Replace"), then
 * opens its front page, every demo page, a search and a missing page at desktop and phone width and
 * checks what a visitor gets:
 *
 *   - text contrast (WCAG AA: 4.5:1, 3:1 for large text) against the colour actually behind it;
 *   - pictures that do not load, pictures without an alt attribute;
 *   - links and buttons without a name, form fields without a label, the page language, one h1 (a
 *     skipped heading level is a warning);
 *   - a page wider than the screen (and the element that causes it);
 *   - sections with nothing in them, and the design library's sample text left on the page;
 *   - console errors and failed requests of the site.
 *
 * Run from builder/ against a local site you can sign in to as an administrator:
 *   WB_LOGIN_CMD='wpgo user login-link admin' node test/gen/sitethemes/audit.mjs <site URL> <out dir> <slug>…
 * WB_LOGIN_CMD prints a one-time sign-in link. The report (report.json, report.md and the screenshots of
 * every page) goes to <out dir>; the exit status is 1 when a page fails.
 */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const [site, out, ...slugs] = process.argv.slice(2)
if (!site || !out || !slugs.length) throw new Error('usage: audit.mjs <site URL> <out dir> <slug>…')
const base = site.replace(/\/$/, '')
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const themesDir = path.join(repo, 'library', 'themes')
const SAMPLES = ['Lorem ipsum', 'Customer name', 'Job title, company', 'A clear headline', 'Your site', 'HAPPY CUSTOMERS', 'example.com', 'Fast delivery']
/** Reported, but no reason to fail the gate. */
const WARN = new Set(['heading-skip'])
const WIDTHS = [
  ['desktop', 1280, 900],
  ['phone', 390, 844],
]

fs.mkdirSync(out, { recursive: true })
const login = execSync(process.env.WB_LOGIN_CMD ?? 'false', { encoding: 'utf8', shell: '/bin/sh' }).match(/https?:\/\/\S+/)?.[0]
if (!login) throw new Error('WB_LOGIN_CMD printed no sign-in link')

const browser = await chromium.launch()
const admin = await browser.newPage({ viewport: { width: 1280, height: 900 } })
await admin.goto(login)

/** Imports a library theme through the Theme Library screen, as a person would. */
async function importTheme(name) {
  await admin.goto(`${base}/wp-admin/themes?page=web-builder-library`, { waitUntil: 'networkidle' })
  const res = await admin.evaluate(async (title) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const D = () => document.querySelector('iframe')?.contentDocument || document
    const card = () => [...D().querySelectorAll('button')].find((b) => b.textContent.trim() === 'Import' && b.closest('article,li,[class*=card]')?.querySelector('h2,h3')?.textContent === title)
    for (let i = 0; i < 40 && !card(); i++) await sleep(250)
    if (!card()) return `no card named ${title}`
    card().click()
    await sleep(1200)
    ;[...D().querySelectorAll('input[type=radio]')].find((r) => /replace/i.test(r.closest('label')?.textContent || ''))?.click()
    const go = [...D().querySelectorAll('button')].find((b) => b.textContent.trim() === 'Import theme')
    if (!go) return 'no Import theme button'
    go.click()
    for (let i = 0; i < 240; i++) {
      await sleep(500)
      const t = D().body.innerText
      if (/is live/.test(t)) return 'live'
      if (/could not/i.test(t)) return t.slice(0, 300)
    }
    return 'the import did not finish'
  }, name)
  if (res !== 'live') throw new Error(`${name}: ${res}`)
}

/** Everything checked inside the page. */
function inspect(samples) {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/) || c.match(/color\(srgb ([^)]+)\)/)
    if (!m) return null
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
    const srgb = c.startsWith('color(')
    return { r: srgb ? p[0] * 255 : p[0], g: srgb ? p[1] * 255 : p[1], b: srgb ? p[2] * 255 : p[2], a: p[3] ?? 1 }
  }
  const over = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 })
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  // The colour behind an element: its own and its ancestors' backgrounds, blended; null over a picture.
  const behind = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null
      if (/gradient/.test(cs.backgroundImage)) return null
      const c = parse(cs.backgroundColor)
      if (c && c.a > 0) {
        layers.push(c)
        if (c.a >= 1) break
      }
    }
    let c = { r: 255, g: 255, b: 255, a: 1 }
    for (const l of layers.reverse()) c = over(l, c)
    return c
  }
  const visible = (el) => {
    // Inside a closed <details> (a phone menu) only the summary shows.
    const shut = el.closest('details:not([open])')
    if (shut && !el.closest('summary')) return false
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05
  }
  const where = (el) => {
    const sec = el.closest('section[id]')
    const txt = (el.innerText || el.getAttribute('aria-label') || el.outerHTML).trim().replace(/\s+/g, ' ').slice(0, 60)
    return `${sec ? '#' + sec.id + ' ' : ''}<${el.tagName.toLowerCase()}> "${txt}"`
  }
  const issues = []
  const add = (kind, el, extra = '') => issues.push({ kind, at: typeof el === 'string' ? el : where(el), extra })

  if (!document.documentElement.lang) add('lang', 'html', 'no lang attribute')

  // Contrast of every visible element that holds text of its own.
  const seen = new Set()
  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG'].includes(el.tagName)) continue
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (!own) continue
    if (el.closest('[aria-hidden="true"], #wpadminbar')) continue
    const cs = getComputedStyle(el)
    const fg = parse(cs.color)
    const bg = behind(el)
    if (!fg || !bg) continue
    const r = ratio(fg.a < 1 ? over(fg, bg) : fg, bg)
    const size = parseFloat(cs.fontSize)
    const bold = Number(cs.fontWeight) >= 700
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5
    if (r < need) {
      const key = `${cs.color}|${where(el)}`
      if (!seen.has(key)) {
        seen.add(key)
        add('contrast', el, `${r.toFixed(2)}:1, needs ${need}:1`)
      }
    }
  }

  for (const img of document.images) {
    if (img.closest('#wpadminbar')) continue
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) add('image', img, `does not load: ${img.currentSrc}`)
    if (!img.hasAttribute('alt')) add('alt', img, img.currentSrc)
  }
  for (const el of document.querySelectorAll('a[href], button')) {
    if (!visible(el) || el.closest('#wpadminbar')) continue
    const name = (el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('title') || [...el.querySelectorAll('img[alt]')].map((i) => i.alt).join('') || el.querySelector('svg title')?.textContent || '').trim()
    if (!name && !el.getAttribute('aria-labelledby')) add('name', el, 'link or button without a name')
    if (el.tagName === 'A' && el.getAttribute('href') === '#') add('link', el, 'href="#"')
  }
  for (const f of document.querySelectorAll('input, select, textarea')) {
    if (['hidden', 'submit', 'button', 'reset'].includes(f.type) || !visible(f) || f.closest('#wpadminbar, [aria-hidden="true"]')) continue
    const labelled = f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || f.closest('label') || (f.id && document.querySelector(`label[for="${CSS.escape(f.id)}"]`)) || f.getAttribute('title')
    if (!labelled) add('label', f, `form field without a label (${f.name || f.type})`)
  }
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => visible(h) && !h.closest('#wpadminbar'))
  const h1 = hs.filter((h) => h.tagName === 'H1').length
  if (h1 !== 1) add('headings', 'page', `${h1} visible h1`)
  let last = 0
  for (const h of hs) {
    const lvl = Number(h.tagName[1])
    if (last && lvl > last + 1) add('heading-skip', h, `h${last} then h${lvl}`)
    last = lvl
  }

  // Wider than the screen: the widest elements that stick out.
  const W = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > W + 1) {
    const wide = [...document.body.querySelectorAll('*')]
      .filter((e) => visible(e) && e.getBoundingClientRect().right > W + 1 && getComputedStyle(e).position !== 'fixed')
      .filter((e) => !e.closest('[style*="overflow"]'))
      .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)
      .slice(0, 3)
    add('overflow', 'page', `scrollWidth ${document.documentElement.scrollWidth} > ${W}: ${wide.map(where).join(' | ')}`)
  }

  for (const sec of document.querySelectorAll('section[id]')) {
    if (!visible(sec)) continue
    const text = sec.innerText.trim()
    const media = sec.querySelector('img, svg, video, iframe, canvas, form')
    if (!text && !media) add('empty', sec, 'section with no text and no picture')
  }
  const body = document.body.innerText
  for (const s of samples) if (body.includes(s)) add('sample', 'page', `sample text "${s}"`)
  return issues
}

const report = []
for (const slug of slugs) {
  const manifest = JSON.parse(fs.readFileSync(path.join(themesDir, slug, 'theme.json'), 'utf8'))
  const demo = JSON.parse(fs.readFileSync(path.join(themesDir, slug, 'demo', 'demo.json'), 'utf8'))
  const name = manifest.name ?? manifest.title ?? slug
  process.stdout.write(`[audit] ${slug}: import… `)
  await importTheme(name)
  // The demo pages as the theme's menu links them: a slug another page already had gets a suffix.
  await admin.goto(`${base}/?audit=${Date.now()}`, { waitUntil: 'networkidle' })
  const linked = await admin.evaluate((origin) => {
    const out = []
    for (const a of document.querySelectorAll('a[href]')) {
      if (!a.querySelector('[data-wb-slot="menu.label"]')) continue
      const u = new URL(a.href, location.href)
      if (u.origin === origin && u.pathname !== '/' && !out.includes(u.pathname)) out.push(u.pathname)
    }
    return out
  }, new URL(base).origin)
  const want = demo.pages.filter((p) => p.slug !== 'home').length
  if (linked.length < want) throw new Error(`${slug}: the menu links ${linked.length} of the ${want} demo pages`)
  const pages = [['front', '/'], ...linked.map((u) => [u.replace(/^\/|\/$/g, '').replace(/\//g, '-'), u]), ['search', '/?s=the'], ['404', '/this-page-does-not-exist/']]
  for (const [label, url] of pages) {
    for (const [dev, w, h] of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } })
      const page = await ctx.newPage()
      const errors = []
      // Failed requests are reported by the response listener (with their address), not twice.
      page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()))
      page.on('response', (r) => r.status() >= 400 && r.url().startsWith(base) && !(label === '404' && r.url().includes('this-page-does-not-exist')) && errors.push(`${r.status()} ${r.url()}`))
      await page.goto(`${base}${url}${url.includes('?') ? '&' : '?'}audit=${Date.now()}`, { waitUntil: 'networkidle' })
      const hgt = await page.evaluate(() => document.documentElement.scrollHeight)
      for (let y = 0; y < hgt; y += 500) {
        await page.evaluate((v) => window.scrollTo(0, v), y)
        await page.waitForTimeout(60)
      }
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(500)
      const issues = await page.evaluate(inspect, SAMPLES)
      for (const e of errors) issues.push({ kind: 'console', at: 'page', extra: e })
      await page.screenshot({ path: path.join(out, `${slug}-${label}-${dev}.png`), fullPage: true })
      report.push({ slug, page: label, url, device: dev, issues })
      await ctx.close()
    }
  }
  const n = report.filter((r) => r.slug === slug).reduce((a, r) => a + r.issues.length, 0)
  console.log(n ? `${n} issue(s)` : 'clean')
}
await browser.close()

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1))
const lines = ['# Theme quality gate', '']
for (const slug of slugs) {
  const rows = report.filter((r) => r.slug === slug && r.issues.length)
  lines.push(`## ${slug}: ${rows.length ? rows.reduce((a, r) => a + r.issues.length, 0) + ' issue(s)' : 'clean'}`, '')
  for (const r of rows) for (const i of r.issues) lines.push(`- ${r.page} (${r.device}) · ${i.kind} · ${i.at} · ${i.extra}`)
  lines.push('')
}
fs.writeFileSync(path.join(out, 'report.md'), lines.join('\n'))
process.exitCode = report.some((r) => r.issues.some((i) => !WARN.has(i.kind))) ? 1 : 0
