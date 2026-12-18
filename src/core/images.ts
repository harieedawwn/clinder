// Pictures inside the source text (docs/spec/images.md): `@anh N: data:image/...` lines at the end, referenced as `![alt](anh:N@x,y,w,h)`.

export interface Crop { x: number; y: number; w: number; h: number }
export interface ImgRef { n: number; crop: Crop | null; clamped: boolean }

const ANH_LINE = /^@anh[ \t]+(\d+)[ \t]*:[ \t]*(.*?)\s*$/
export const IMG_OK = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/
const REF = /\(anh:(\d+)(?:@([^)\s]*))?\)/g

export const hasPictures = (source: string): boolean => /^@anh[ \t]+\d+[ \t]*:/m.test(source)

export interface SplitResult {
  /** Source without `@anh` lines (they are removed, so later line numbers shift only if they were mid-text). */
  text: string
  images: Map<number, string>
  /** 1-based lines whose picture was not an allowed data URL. */
  bad: number[]
}

export function splitImages(source: string): SplitResult {
  const images = new Map<number, string>()
  const bad: number[] = []
  if (!hasPictures(source)) return { text: source, images, bad }
  const kept: string[] = []
  source.split('\n').forEach((line, i) => {
    const m = ANH_LINE.exec(line)
    if (!m) return void kept.push(line)
    if (IMG_OK.test(m[2])) images.set(+m[1], m[2])
    else bad.push(i + 1)
  })
  return { text: kept.join('\n').replace(/\s+$/, '') + '\n', images, bad }
}

/** Source with `@anh` lines blanked in place, keeping every line number intact (used by the parser). */
export function blankImages(source: string): string {
  return hasPictures(source) ? source.split('\n').map((l) => (ANH_LINE.test(l) ? '' : l)).join('\n') : source
}

export function joinImages(text: string, images: Map<number, string>): string {
  const lines = [...images].sort((a, b) => a[0] - b[0]).map(([n, d]) => `@anh ${n}: ${d}`)
  const head = text.replace(/\s+$/, '')
  return lines.length ? `${head}\n\n${lines.join('\n')}\n` : head ? head + '\n' : ''
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function parseCrop(raw: string): { crop: Crop; clamped: boolean } | null {
  const p = raw.split(',').map((s) => Number(s))
  if (p.length !== 4 || p.some((v) => !Number.isFinite(v))) return null
  const x = clamp(p[0], 0, 99)
  const y = clamp(p[1], 0, 99)
  const w = clamp(p[2], 1, 100 - x)
  const h = clamp(p[3], 1, 100 - y)
  return { crop: { x, y, w, h }, clamped: x !== p[0] || y !== p[1] || w !== p[2] || h !== p[3] }
}

export const cropText = (c: Crop): string => [c.x, c.y, c.w, c.h].map((v) => Math.round(v * 10) / 10).join(',')

/** Every picture reference in the text, in order. A malformed crop counts as clamped and is dropped. */
export function refsIn(text: string): ImgRef[] {
  const out: ImgRef[] = []
  for (const m of text.matchAll(REF)) {
    const c = m[2] ? parseCrop(m[2]) : null
    out.push({ n: +m[1], crop: c?.crop ?? null, clamped: Boolean(m[2]) && (!c || c.clamped) })
  }
  return out
}

/** Distinct picture numbers referenced by the text, ascending. */
export const refNumbers = (text: string): number[] => [...new Set(refsIn(text).map((r) => r.n))].sort((a, b) => a - b)

export const nextFreeNumber = (text: string, images: Map<number, string>): number => {
  let n = 1
  const used = new Set([...refNumbers(text), ...images.keys()])
  while (used.has(n)) n++
  return n
}

/** Rewrites the crop of the `k`-th (0-based) reference to picture `n`. */
export function setCrop(text: string, n: number, k: number, crop: Crop | null): string {
  let seen = -1
  return text.replace(REF, (all, num: string) => {
    if (+num !== n || ++seen !== k) return all
    return `(anh:${n}${crop ? '@' + cropText(crop) : ''})`
  })
}

// --- registry: the images of the most recently parsed set, read by the renderer (one set is on screen at a time) ---
let active = new Map<number, string>()
const listeners = new Set<() => void>()
export const activeImages = (): Map<number, string> => active
export function setActiveImages(m: Map<number, string>): void {
  if (m.size === active.size && [...m].every(([k, v]) => active.get(k) === v)) return
  active = m
  listeners.forEach((f) => f())
}
export function onImagesChange(f: () => void): void {
  listeners.add(f)
}

/** Pixel size read from a data URL header (PNG, JPEG, WebP), or null. Lets the renderer crop without loading the image. */
const sizes = new Map<string, [number, number] | null>()
export function imageSize(dataUrl: string): [number, number] | null {
  const hit = sizes.get(dataUrl)
  if (hit !== undefined) return hit
  let out: [number, number] | null = null
  try {
    const b = atob(dataUrl.slice(dataUrl.indexOf(',') + 1, dataUrl.indexOf(',') + 1 + 11000))
    const u = (i: number) => b.charCodeAt(i)
    if (dataUrl.startsWith('data:image/png')) out = [(u(16) << 24) | (u(17) << 16) | (u(18) << 8) | u(19), (u(20) << 24) | (u(21) << 16) | (u(22) << 8) | u(23)]
    else if (dataUrl.startsWith('data:image/webp')) {
      const t = b.slice(12, 16)
      if (t === 'VP8 ') out = [(u(26) | (u(27) << 8)) & 0x3fff, (u(28) | (u(29) << 8)) & 0x3fff]
      else if (t === 'VP8L') {
        const v = u(21) | (u(22) << 8) | (u(23) << 16) | (u(24) << 24)
        out = [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]
      } else if (t === 'VP8X') out = [(u(24) | (u(25) << 8) | (u(26) << 16)) + 1, (u(27) | (u(28) << 8) | (u(29) << 16)) + 1]
    } else {
      for (let i = 2; i + 9 < b.length; ) {
        if (u(i) !== 0xff) { i++; continue }
        const mk = u(i + 1)
        if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) { out = [(u(i + 7) << 8) | u(i + 8), (u(i + 5) << 8) | u(i + 6)]; break }
        i += 2 + ((u(i + 2) << 8) | u(i + 3))
      }
    }
    if (out && !(out[0] > 0 && out[1] > 0)) out = null
  } catch {
    out = null
  }
  sizes.set(dataUrl, out)
  return out
}
