/**
 * Screenshots a library theme's front page as a visitor sees it: assets/screenshot.png (1200 × 900,
 * the top of the page) and, for review, a full-page image next to it in the given folder.
 * Run from builder/: `node test/gen/sitethemes/shoot.mjs <slug> <site url> [review dir]`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const [slug, url, review] = process.argv.slice(2)
if (!slug || !url) throw new Error('usage: shoot.mjs <slug> <url> [review dir]')
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } })
await page.goto(url, { waitUntil: 'networkidle' })
// Scroll through once so every entrance animation has run, then back to the top.
const h = await page.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y < h; y += 400) {
  await page.evaluate((v) => window.scrollTo(0, v), y)
  await page.waitForTimeout(120)
}
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(900)
await page.screenshot({ path: path.join(repo, 'library', 'themes', slug, 'assets', 'screenshot.png') })
if (review) {
  fs.mkdirSync(review, { recursive: true })
  await page.screenshot({ path: path.join(review, `${slug}-full.png`), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(review, `${slug}-mobile.png`), fullPage: true })
}
await browser.close()
console.log(`[shoot] ${slug}`)
