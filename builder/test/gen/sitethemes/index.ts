/**
 * The native library themes made from data (sitethemes.gen.ts writes their packages): every module
 * of this folder that exports a SiteSpec, in slug order.
 */
import type { SiteSpec } from './types'

const mods = import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts', '!./types.ts'], { eager: true })

const isSpec = (v: unknown): v is SiteSpec => !!v && typeof v === 'object' && typeof (v as SiteSpec).slug === 'string' && Array.isArray((v as SiteSpec).front)

export const SITE_THEMES: SiteSpec[] = Object.values(mods)
  .flatMap((m) => Object.values(m).filter(isSpec))
  .sort((a, b) => a.slug.localeCompare(b.slug))
