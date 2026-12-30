// Seeded PRNG (mulberry32). State is a plain number so a run can be saved as JSON.
export interface Rng { s: number }

export function makeRng(seed: number): Rng {
  return { s: seed | 0 }
}

/** Next float in [0, 1). Mutates the state. */
export function next(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) | 0
  let t = Math.imul(r.s ^ (r.s >>> 15), 1 | r.s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function int(r: Rng, n: number): number {
  return Math.floor(next(r) * n)
}

export function shuffleInPlace<T>(r: Rng, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Index drawn in proportion to the weights (all ≥ 0, not all 0). */
export function weighted(r: Rng, weights: readonly number[]): number {
  let x = next(r) * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < weights.length; i++) if ((x -= weights[i]) < 0) return i
  return weights.length - 1
}
