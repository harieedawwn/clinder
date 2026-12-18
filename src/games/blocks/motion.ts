// Easing curves shared by the canvas tweens (same curves as src/styles/motion.css).

function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const d = (3 * ax * t + 2 * bx) * t + cx
      if (Math.abs(d) < 1e-6) break
      t -= (sx(t) - x) / d
    }
    return ((ay * t + by) * t + cy) * t
  }
}

export const easeOut = bezier(0.22, 1, 0.36, 1)
export const easeInOut = bezier(0.65, 0, 0.35, 1)

const SPRING: [number, number][] = [[0, 0], [0.07, 0.5], [0.15, 0.86], [0.24, 1.02], [0.3, 1.04], [0.41, 1.01], [1, 1]]
/** The --spring token: small overshoot (~4%) then settle. */
export function spring(x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  for (let i = 1; i < SPRING.length; i++) {
    const [b, vb] = SPRING[i]
    const [a, va] = SPRING[i - 1]
    if (x <= b) return va + ((vb - va) * (x - a)) / (b - a)
  }
  return 1
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
