// @vitest-environment jsdom
/**
 * Ready-made sections as widgets in container cells (patch 0045): the nested section renders the same
 * markup as at the top level, inside its own query container; a nested form posts to itself; the
 * reducer nests any widget kind and the depth limit is 9 levels.
 */
import { describe, expect, it } from 'vitest'
import { KINDS, MAX_DEPTH, WIDGET_KINDS, createLayout, createSection, initialDoc } from '@/builder/data'
import { renderStatic } from '@/builder/live/renderStatic'
import { historyReducer, initHistory } from '@/builder/store'
import { variantDoc, variantsOf } from '@/builder/variants'
import type { DocState, Section } from '@/builder/types'

const site = initialDoc.site
const opts = { postId: 7, formAction: (id: string) => `https://x.test/form/${id}`, siteUrl: 'https://x.test' }
const html = (doc: DocState) => new DOMParser().parseFromString(renderStatic(doc, opts).html, 'text/html')

function inCell(sub: Section): Section {
  const outer = createLayout('flex', 'col')
  outer.items = outer.items.map((it, i) => (i === 0 ? { ...it, title: 'layout', text: '', sub } : it))
  return outer
}

describe('nested widgets', () => {
  it.each(WIDGET_KINDS.filter((k) => k !== 'form'))('%s renders the same markup in a cell as at the top level', (kind) => {
    const s = createSection(kind)
    const top = html({ site, sections: [s] }).querySelector('section.sf > div.relative')!
    const nested = html({ site, sections: [inCell(s)] }).getElementById(s.id)!
    expect(nested.classList.contains('@container')).toBe(true)
    const inner = nested.querySelector(':scope > div.relative')!
    expect(inner.innerHTML).toBe(top.innerHTML)
  })

  it('a nested form posts to its own section', () => {
    const form = createSection('form')
    const doc = html({ site, sections: [inCell(form)] })
    const action = doc.querySelector('form')?.getAttribute('action')
    expect(action).toBe(`https://x.test/form/${form.id}`)
  })

  it('nests any widget through the reducer, up to MAX_DEPTH levels', () => {
    expect(MAX_DEPTH).toBe(9)
    const outer = createLayout('flex', 'col')
    const doc: DocState = { site, sections: [outer] }
    const hero = createSection('hero')
    const h = historyReducer(initHistory(doc), { type: 'nest', id: outer.id, itemId: outer.items[0].id, section: hero })
    const d = h.entries[h.cursor]
    expect(d.label).toContain(KINDS.hero.name)
    expect(d.doc.sections[0].items[0].sub?.kind).toBe('hero')
  })

  it('switches the design of a section in a cell (patch 0046)', () => {
    const hero = createSection('hero')
    const outer = inCell(hero)
    const doc: DocState = { site, sections: [outer] }
    const v = variantsOf('hero').find((x) => x.id !== (hero.content.variant || 'default'))!
    const next = variantDoc(doc, hero.id, v.id)
    expect(next).not.toBeNull()
    const sub = next!.sections[0].items[0].sub!
    expect(sub.id).toBe(hero.id)
    expect(sub.content.variant).toBe(v.id)
    expect(doc.sections[0].items[0].sub!.content.variant ?? '').not.toBe(v.id)
    expect(variantDoc(next!, hero.id, v.id)).toBeNull()
  })
})
