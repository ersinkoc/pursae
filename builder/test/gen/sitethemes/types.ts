/**
 * A native Web Builder library theme, described as data (plan v2, Faz 6). sitethemes.gen.ts turns one
 * SiteSpec into a whole theme package under library/themes/<slug>/: the builder parts (one site layout,
 * the page templates, the demo pages), theme.json, the demo file, the classic templates and stylesheet
 * (used while the builder is off), the fonts and the readme. The artwork is SVG in art/<slug>/<id>.svg,
 * rendered to demo/images/<slug>-<id>.jpg by render-art.mjs.
 *
 * Every section is made with the editor's own factories (createVariantSection), so the docs are what the
 * editor would write; a block only names a design of the library and the copy that goes into it.
 */
import type { SectionKind, SiteSettings } from '@/builder/types'

/** Where a block sits: the page paper, the alternate band, the dark band or the brand colour. */
export type Band = 'paper' | 'cream' | 'deep' | 'brand'

export interface BlockItem {
  title: string
  text: string
  /** An icon name of the editor's icon set (ICON_SET). */
  icon?: string
  href?: string
  /** `{{media:<id>}}` for designs whose cards carry a photo. */
  image?: string
}

/** One section: a kind, a design of the library for it, and the copy. */
export interface Block {
  kind: SectionKind
  /** A variant id of the design library (default: the kind's built-in design). */
  design?: string
  name?: string
  band?: Band
  /** Content keys over the design's own sample (fields of the kind and the design's extras). */
  content?: Record<string, string>
  /** The item list (cards, steps, questions…); omitted: the design's sample items. */
  items?: BlockItem[]
  align?: 'left' | 'center'
  padding?: number
}

export interface MenuItem {
  title: string
  /** A demo page key (pages[].key) … */
  page?: string
  /** … or a site URL. */
  url?: string
}

export interface FontFile {
  /** CSS family name as the builder knows it (Google Fonts). */
  family: string
  /** A .woff2 that already ships in another library theme (assets/fonts/<file>), copied into this one. */
  file: string
  /** CSS weight range of the file, e.g. "400 700". */
  weight: string
}

export interface SiteSpec {
  slug: string
  name: string
  version: string
  /** theme.json category (themeCategories). */
  category: string
  /** At most 80 characters, one line. */
  style: string
  description: string
  tags: string[]
  /** The site's tagline in the demo (blogdescription). */
  tagline: string
  site: SiteSettings
  colors: {
    paper: string // page background
    cream: string // alternate band
    deep: string // footer / dark band
    ink: string // heading colour
    text: string // body text (classic stylesheet)
    muted: string
    line: string
  }
  /** Every band uses the dark palette (light text). */
  dark?: boolean
  fonts: { heading: FontFile; body: FontFile }
  /** The artwork: art/<slug>/<id>.svg, rendered at w × h. hero and about are expected. */
  media: { id: string; alt: string; w: number; h: number }[]
  banner?: Block
  nav: Block
  footer: Block
  front: Block[]
  /** Demo pages (builder docs and their classic copies). `intro` is the classic page's text. */
  pages: { key: string; slug: string; title: string; intro: string; blocks: Block[] }[]
  notFound: Block[]
  menus: { primary: MenuItem[]; footer: MenuItem[] }
  /** Short lines for the readme: what the demo contains. */
  readme: string
}
