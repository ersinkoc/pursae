/**
 * The canvas as an artboard and several layers selected at once (patch 0051): the page's width and
 * scale, the zoom steps, what select all / Shift / Cmd pick, and the actions on all picked layers.
 */
import { describe, expect, it } from 'vitest'
import { blankDoc, createLayout, createSection } from '@/builder/data'
import { allPicks, livePicks, outerPicks, rangePicks, runPicks, togglePick } from '@/builder/picks'
import type { DocState, Section } from '@/builder/types'
import { artboard, readView, stepZoom } from '@/builder/view'

const docOf = (...sections: Section[]): DocState => ({ ...blankDoc(), sections })
const panel = { w: 960, h: 800 }

describe('artboard', () => {
  it('lays the page out at the chosen screen and scales it to the panel', () => {
    expect(artboard('desktop', { size: '1920', zoom: 'fit' }, panel)).toEqual({ width: 1920, height: 1080, scale: 0.5, framed: false })
  })
  it('auto fills a wide panel at 100% and never goes under a desktop width', () => {
    expect(artboard('desktop', { size: 'auto', zoom: 'fit' }, { w: 1553, h: 900 })).toMatchObject({ width: 1553, scale: 1, framed: false })
    expect(artboard('desktop', { size: 'auto', zoom: 'fit' }, panel)).toMatchObject({ width: 1280, scale: 0.75 })
  })
  it('fits the whole page, keeps a fixed zoom, and never enlarges to fit', () => {
    expect(artboard('desktop', { size: '1280', zoom: 'page' }, panel, 7040)).toMatchObject({ width: 1280, scale: 0.1, framed: true })
    expect(artboard('desktop', { size: '1280', zoom: 2 }, panel)).toMatchObject({ width: 1280, scale: 2, framed: false })
    expect(artboard('mobile', { size: '1920', zoom: 'fit' }, panel)).toMatchObject({ width: 400, scale: 1, framed: true })
  })
  it('steps the zoom and repairs a stored view', () => {
    expect([stepZoom(0.61, 1), stepZoom(0.61, -1), stepZoom(1, 1), stepZoom(4, 1), stepZoom(0.1, -1)]).toEqual([0.67, 0.5, 1.25, 4, 0.1])
    expect(readView({ size: 'x', zoom: 99 })).toEqual({ size: 'auto', zoom: 4 })
    expect(readView(null)).toEqual({ size: 'auto', zoom: 'fit' })
  })
})

describe('several layers', () => {
  const nav = createSection('nav')
  const hero = createSection('hero')
  const faq = createSection('faq')
  const doc = docOf(nav, hero, faq)
  const sec = (s: Section) => ({ sectionId: s.id })

  it('select all takes every section; Cmd adds and removes; Shift takes the rows between', () => {
    expect(allPicks(doc)).toEqual([sec(nav), sec(hero), sec(faq)])
    expect(togglePick([sec(nav)], sec(faq))).toEqual([sec(nav), sec(faq)])
    expect(togglePick([sec(nav), sec(faq)], sec(nav))).toEqual([sec(faq)])
    const rows = [sec(nav), { sectionId: nav.id, el: 'brand' }, sec(hero), sec(faq)]
    expect(rangePicks(rows, sec(hero), sec(nav))).toEqual(rows.slice(0, 3))
    expect(rangePicks(rows, null, sec(hero))).toEqual([sec(hero)])
  })

  it('an action on a container covers the picked layers inside it', () => {
    const box = createLayout('flex', 'col')
    const inner = createLayout('flex', 'col')
    box.items[0] = { ...box.items[0], title: 'layout', sub: inner }
    const d = docOf(box)
    expect(outerPicks(d, [{ sectionId: inner.id }, { sectionId: box.id, el: 'title' }, sec(box)])).toEqual([sec(box)])
  })

  it('deletes, duplicates and hides all of them in one new doc', () => {
    const del = runPicks(doc, [sec(nav), sec(faq)], 'delete')
    expect(del.doc.sections.map((s) => s.kind)).toContain('hero')
    expect(del.doc.sections.some((s) => s.id === faq.id)).toBe(false)
    expect(del.done + (del.note ? 1 : 0)).toBe(2) // a fixed menu says why it stays

    const dup = runPicks(doc, [sec(hero), sec(faq)], 'duplicate')
    expect(dup.done).toBe(2)
    expect(dup.doc.sections.map((s) => s.kind)).toEqual(['nav', 'hero', 'hero', 'faq', 'faq'])

    const part = runPicks(docOf({ ...hero, hidden: true }, faq), [sec(hero), sec(faq), { sectionId: faq.id, el: 'title' }], 'hide')
    expect(part.doc.sections.map((s) => s.hidden)).toEqual([true, true]) // some shown: hide those
    expect(runPicks(part.doc, [sec(hero), sec(faq)], 'hide').doc.sections.map((s) => s.hidden)).toEqual([false, false])
    expect(doc.sections).toHaveLength(3)
  })

  it('two parts of one section are both deleted', () => {
    const r = runPicks(doc, [{ sectionId: hero.id, el: 'title' }, { sectionId: hero.id, el: 'body' }], 'delete')
    const els = r.doc.sections[1].els!
    expect([els.title?.removed, els.body?.removed]).toEqual([true, true])
  })

  it('drops picks that are gone', () => {
    const picks = [sec(hero), { sectionId: 'x' }, { sectionId: faq.id, el: 'items.nope.title' }]
    expect(livePicks(doc, picks)).toEqual([sec(hero)])
    const same = [sec(hero)]
    expect(livePicks(doc, same)).toBe(same)
  })
})
