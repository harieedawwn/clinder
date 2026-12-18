// Markdown subset → sanitized HTML (lazy chunk: marked + DOMPurify). Content is untrusted (share links, files).
import DOMPurify from 'dompurify'
import { Marked } from 'marked'
import { IMG_OK, activeImages, cropText, imageSize, parseCrop } from '../core/images'
import { extractMath, highlights, keywords, mathSource, restoreMath, type MathSpan } from './tokens'

export interface MdOptions {
  /** Inline only (options, statements, chips): no paragraphs, lists or tables. */
  inline?: boolean
  /** Keep [[keywords]] as <mark class="kw" data-k> (essay answers). */
  kw?: boolean
}

export type Tex = (m: MathSpan) => string

const md = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  // Subset: no headings (setext "---" belongs to the format) and no indented code blocks (indent is continuation).
  tokenizer: { heading: () => undefined, lheading: () => undefined, code: () => undefined },
})

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  } else if (node.tagName === 'IMG') {
    node.setAttribute('loading', 'lazy')
    node.setAttribute('decoding', 'async')
    // data: URLs are allowed in <img src> only for the three picture types the app itself produces.
    const src = node.getAttribute('src') ?? ''
    if (/^data:/i.test(src) && !IMG_OK.test(src)) node.removeAttribute('src')
  }
})

const PURIFY = { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'], FORBID_ATTR: ['style'] }

const ANH_MD = /\(anh:(\d+)(?:@([^)\s]*))?\)/g
const ANH_IMG = /<img\b[^>]*?src="#anh\/(\d+)(?:\/([\d.,]+))?"[^>]*>/g

/** `anh:N@crop` → a harmless fragment URL the sanitizer keeps; resolved to the picture after sanitizing. */
const hideAnh = (src: string): string =>
  src.includes('(anh:')
    ? src.replace(ANH_MD, (_, n: string, c?: string) => {
        const crop = c ? parseCrop(c) : null
        return `(#anh/${n}${crop ? '/' + cropText(crop.crop) : ''})`
      })
    : src

/** Resolves `#anh/N[/crop]` images to the stored data URL, cropped with a clipped, scaled wrapper (no canvas). */
function showAnh(html: string): string {
  if (!html.includes('#anh/')) return html
  const images = activeImages()
  return html.replace(ANH_IMG, (tag, n: string, c?: string) => {
    const alt = /alt="([^"]*)"/.exec(tag)?.[1] ?? ''
    const url = images.get(+n)
    if (!url) return `<span class="pic-miss">${alt || `Ảnh ${n}`}</span>`
    const size = imageSize(url)
    const crop = c && size ? parseCrop(c)?.crop : undefined
    const img = (style: string) => `<img src="${url}" alt="${alt}" loading="lazy" decoding="async"${style ? ` style="${style}"` : ''}>`
    if (!crop || !size) return `<span class="pic" data-n="${n}">${img('')}</span>`
    const [W, H] = size
    const ar = (crop.w * W) / (crop.h * H)
    const style = `position:absolute;max-width:none;width:${(10000 / crop.w).toFixed(2)}%;left:${((-crop.x / crop.w) * 100).toFixed(2)}%;margin-top:${((-crop.y / crop.w) * (H / W) * 100).toFixed(2)}%`
    return `<span class="pic crop" data-n="${n}" data-crop="${cropText(crop)}" style="aspect-ratio:${ar.toFixed(4)}">${img(style)}</span>`
  })
}

export function toHtml(src: string, opts: MdOptions, tex: Tex | null): string {
  const { text, math } = extractMath(hideAnh(src))
  const body = highlights(keywords(text, !!opts.kw))
  const raw = opts.inline ? md.parseInline(body) : md.parse(body)
  const clean = showAnh(DOMPurify.sanitize(raw as string, PURIFY))
  return restoreMath(clean, math, (m) => {
    const out = tex ? tex(m) : mathSource(m)
    return m.display ? `<span class="math-block">${out}</span>` : out
  })
}
