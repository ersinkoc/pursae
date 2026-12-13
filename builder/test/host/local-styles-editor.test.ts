/**
 * Local styles in the editor (patch 0044): the reducer's local actions, and every copy path carrying an
 * item's keys (els and local) onto its new id; deleting an item drops its keys.
 */
import { describe, expect, it } from 'vitest'
import { blankDoc, cloneSection, createSection } from '@/builder/data'
import { remapItemKeys } from '@/builder/localStyles'
import { duplicateSelection, type SelCtx } from '@/builder/selectionActions'
import { historyReducer, initHistory, type DocAction } from '@/builder/store'
import type { DocState, Section } from '@/builder/types'

const run = (doc: DocState, a: DocAction) => {
  const h = historyReducer(initHistory(doc), a)
  return { doc: h.entries[h.cursor].doc, label: h.entries[h.cursor].label }
}

function features(): { doc: DocState; s: Section; item: string } {
  const s = createSection('features')
  s.items = s.items.slice(0, 3) // room to duplicate a card (at most 6)
  const item = s.items[0].id
  s.els = { title: { mt: 40 }, [`items.${item}.title`]: { mt: 20 } }
  s.local = {
    title: { v: [{ bp: 'mobile', st: '', p: { 'font-size': '28px' } }] },
    [`items.${item}.title`]: { v: [{ bp: '', st: 'hover', p: { color: 'red' } }] },
  }
  const doc = { ...blankDoc(), sections: [s] }
  return { doc, s, item }
}

function ctx(doc: DocState): SelCtx & { last: () => DocState } {
  let cur = doc
  return {
    doc,
    dispatch: (a) => {
      cur = run(cur, a as DocAction).doc
    },
    select: () => {},
    notify: () => {},
    remove: () => {},
    last: () => cur,
  } as SelCtx & { last: () => DocState }
}

describe('local styles: reducer', () => {
  it('sets, merges and removes declarations of one variant', () => {
    const { doc, s } = features()
    let d = run(doc, { type: 'local', id: s.id, el: 'title', bp: 'tablet', st: '', decls: { 'font-size': '34px' } })
    expect(d.label).toBe('Responsive style changed')
    expect(d.doc.sections[0].local?.title.v).toContainEqual({ bp: 'tablet', st: '', p: { 'font-size': '34px' } })
    d = run(d.doc, { type: 'local', id: s.id, el: 'title', bp: 'tablet', st: '', decls: { 'font-size': null } })
    expect(d.doc.sections[0].local?.title.v.some((v) => v.bp === 'tablet')).toBe(false)
    // The mobile variant stays.
    expect(d.doc.sections[0].local?.title.v).toContainEqual({ bp: 'mobile', st: '', p: { 'font-size': '28px' } })
  })

  it('drops local when the last entry goes', () => {
    const s = createSection('hero')
    const doc = { ...blankDoc(), sections: [s] }
    let d = run(doc, { type: 'local', id: s.id, el: 'title', bp: '', st: 'hover', decls: { color: 'red' } }).doc
    d = run(d, { type: 'local', id: s.id, el: 'title', bp: '', st: 'hover', decls: { color: null } }).doc
    expect(d.sections[0].local).toBeUndefined()
  })

  it('pastes and resets a whole entry', () => {
    const { doc, s } = features()
    const entry = { v: [{ bp: '' as const, st: 'active' as const, p: { opacity: '.8' } }] }
    let d = run(doc, { type: 'localEntry', id: s.id, el: 'body', entry }).doc
    expect(d.sections[0].local?.body).toEqual(entry)
    d = run(d, { type: 'localEntry', id: s.id, el: 'body', entry: null }).doc
    expect(d.sections[0].local?.body).toBeUndefined()
  })
})

describe('local styles: copies follow the new item ids', () => {
  it('remapItemKeys keeps the whole rest of the key', () => {
    const out = remapItemKeys({ 'items.a.x.y': 1, title: 2 }, new Map([['a', 'b']]), false, (v) => v)
    expect(out).toEqual({ 'items.b.x.y': 1, title: 2 })
  })

  it('cloneSection moves els and local keys and deep-copies', () => {
    const { s, item } = features()
    const c = cloneSection(s)
    const nid = c.items[0].id
    expect(nid).not.toBe(item)
    expect(c.els?.[`items.${nid}.title`]).toEqual({ mt: 20 })
    expect(c.local?.[`items.${nid}.title`]).toEqual(s.local?.[`items.${item}.title`])
    expect(c.local?.[`items.${item}.title`]).toBeUndefined()
    c.local!.title.v[0].p['font-size'] = '1px'
    expect(s.local!.title.v[0].p['font-size']).toBe('28px')
  })

  it('duplicating a section (any kind) moves its item keys', () => {
    const { doc, s } = features()
    const d = run(doc, { type: 'duplicate', id: s.id }).doc
    const copy = d.sections[1]
    const nid = copy.items[0].id
    expect(copy.els?.[`items.${nid}.title`]).toEqual({ mt: 20 })
    expect(copy.local?.[`items.${nid}.title`]?.v[0].st).toBe('hover')
    expect(copy.local?.title).toBeDefined()
  })

  it('duplicating an item copies its local keys', () => {
    const { doc, s, item } = features()
    const c = ctx(doc)
    expect(duplicateSelection(c, { sectionId: s.id, el: `items.${item}.card` })).toBe(true)
    const after = c.last().sections[0]
    const added = after.items.find((i) => !s.items.some((o) => o.id === i.id))!
    expect(after.local?.[`items.${added.id}.title`]).toEqual(s.local?.[`items.${item}.title`])
    expect(after.local?.[`items.${item}.title`]).toBeDefined()
  })
})

