// Highlighter inks (docs/spec/games.md §4): 6 hues at matched OKLCH lightness, flat tiles with a lighter top edge
// and a darker bottom edge. Converted to sRGB here so canvas never depends on oklch() support.

const HUES = [96, 352, 150, 238, 58, 282] // yellow, pink, green, blue, orange, violet-blue
const CHROMA = [0.15, 0.12, 0.13, 0.11, 0.14, 0.12]

function oklchToRgb(l: number, c: number, hDeg: number): [number, number, number] {
  const h = (hDeg * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  return lin.map((v) => {
    const x = Math.max(0, Math.min(1, v))
    return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))
  }) as [number, number, number]
}

const css = ([r, g, b]: number[], a = 1) => (a === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${a})`)

export interface Ink {
  rgb: [number, number, number]
  fill: string
  top: string
  bottom: string
  /** Same ink at alpha, for tints and sweeps. */
  alpha: (a: number) => string
}

export function inks(dark: boolean): Ink[] {
  const L = dark ? 0.8 : 0.84
  const k = dark ? 0.85 : 1
  return HUES.map((h, i) => {
    const c = CHROMA[i] * k
    const rgb = oklchToRgb(L, c, h)
    return {
      rgb,
      fill: css(rgb),
      top: css(oklchToRgb(L + 0.07, c * 0.8, h)),
      bottom: css(oklchToRgb(L - 0.1, c * 1.05, h)),
      alpha: (a: number) => css(rgb, a),
    }
  })
}

export interface Theme {
  dark: boolean
  bg: string
  surface: string
  ink: [number, number, number]
  line: string
  inks: Ink[]
}

function parseColor(v: string): [number, number, number] {
  const s = v.trim()
  if (s.startsWith('#')) {
    const n = s.length === 4 ? s.slice(1).replace(/./g, (c) => c + c) : s.slice(1, 7)
    return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number]
  }
  const m = s.match(/\d+(\.\d+)?/g)
  return m ? (m.slice(0, 3).map(Number) as [number, number, number]) : [0, 0, 0]
}

/** Reads the current theme tokens from <html>. */
export function readTheme(): Theme {
  const st = getComputedStyle(document.documentElement)
  const get = (n: string) => st.getPropertyValue(n)
  const bg = parseColor(get('--bg'))
  const dark = bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11 < 110
  return { dark, bg: css(bg), surface: css(parseColor(get('--surface'))), ink: parseColor(get('--ink')), line: css(parseColor(get('--line'))), inks: inks(dark) }
}

export const inkAlpha = (t: Theme, a: number) => css(t.ink, a)
