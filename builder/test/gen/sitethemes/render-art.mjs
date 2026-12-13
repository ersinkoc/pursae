/**
 * Renders the native library themes' artwork: test/gen/sitethemes/art/<slug>/<id>.svg becomes
 * library/themes/<slug>/demo/images/<slug>-<id>.jpg at the SVG's own width × height.
 * Run from builder/: `node test/gen/sitethemes/render-art.mjs [slug…]`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '..', '..', '..', '..')
const art = path.join(here, 'art')
const only = process.argv.slice(2)

const browser = await chromium.launch()
const page = await browser.newPage()
let n = 0
for (const slug of fs.readdirSync(art).sort()) {
  if (only.length && !only.includes(slug)) continue
  for (const file of fs.readdirSync(path.join(art, slug)).filter((f) => f.endsWith('.svg')).sort()) {
    const svg = fs.readFileSync(path.join(art, slug, file), 'utf8')
    const w = Number(/<svg[^>]*\bwidth="(\d+)"/.exec(svg)?.[1])
    const h = Number(/<svg[^>]*\bheight="(\d+)"/.exec(svg)?.[1])
    if (!w || !h) throw new Error(`${slug}/${file}: the <svg> needs width and height in pixels`)
    await page.setViewportSize({ width: w, height: h })
    await page.setContent(`<!doctype html><html><body style="margin:0;overflow:hidden">${svg}</body></html>`)
    const out = path.join(repo, 'library', 'themes', slug, 'demo', 'images', `${slug}-${file.replace(/\.svg$/, '.jpg')}`)
    fs.mkdirSync(path.dirname(out), { recursive: true })
    await page.screenshot({ path: out, type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: w, height: h } })
    n++
  }
}
await browser.close()
console.log(`[render-art] ${n} images`)
