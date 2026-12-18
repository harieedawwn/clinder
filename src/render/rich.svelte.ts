// Loader + entry point for rendering content. Markdown and math chunks load lazily; until then text is shown plain.
import { onImagesChange } from '../core/images'
import { findEmbeds, type EmbedSpan } from '../core/embeds/index'
import type { MdOptions, Tex } from './markdown'
import { hasMath, plainHtml } from './tokens'

type ToHtml = (src: string, opts: MdOptions, tex: Tex | null) => string

const ready = $state({ md: false, tex: false })
const pics = $state({ v: 0 })
onImagesChange(() => pics.v++)
let md: ToHtml | null = null
let tex: Tex | null = null
let mdLoad: Promise<void> | null = null
let texLoad: Promise<void> | null = null

/** Loads the markdown chunk, plus KaTeX when `math`. Safe to call often; never rejects. */
export function loadRender(math = false): Promise<void> {
  mdLoad ??= import('./markdown').then((m) => {
    md = m.toHtml
    ready.md = true
  })
  if (math)
    texLoad ??= import('./math').then((m) => {
      tex = m.tex
      ready.tex = true
    })
  return Promise.all([mdLoad, math ? texLoad : null]).then(
    () => undefined,
    () => undefined,
  )
}

/** Embeds in content (cheap pre-check: most content has none). */
export const embedsOf = (src: string): EmbedSpan[] => (/:::|```|~~~/.test(src) ? findEmbeds(src) : [])

/**
 * Sanitized HTML for content; reactive to chunk loading when read inside $derived. Each embed becomes an empty
 * `<div class="embed" data-embed="k">` placeholder (added after sanitizing) that Rich.svelte mounts a renderer into.
 */
export function toHtml(src: string, opts: MdOptions = {}, spans: EmbedSpan[] = embedsOf(src)): string {
  if (!spans.length) return partHtml(src, opts)
  const lines = src.split('\n')
  let out = ''
  let at = 0
  spans.forEach((sp, k) => {
    out += partHtml(lines.slice(at, sp.start).join('\n'), opts) + `<div class="embed" data-embed="${k}"></div>`
    at = sp.end
  })
  return out + partHtml(lines.slice(at).join('\n'), opts)
}

function partHtml(src: string, opts: MdOptions): string {
  if (!src.trim()) return ''
  const math = hasMath(src)
  if (src.includes('(anh:')) void pics.v
  if (!ready.md || (math && !ready.tex)) void loadRender(math)
  if (!ready.md || !md) return plainHtml(src)
  return md(src, opts, math && ready.tex ? tex : null)
}

export { hasMath }
