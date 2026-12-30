// The six highlighter hues at matched OKLCH lightness, converted to sRGB (WebGL has no oklch()).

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

/** Ink colours 0–255 for the current theme. */
export function inkColors(dark: boolean): [number, number, number][] {
  return HUES.map((h, i) => oklchToRgb(dark ? 0.8 : 0.84, CHROMA[i] * (dark ? 0.85 : 1), h))
}
