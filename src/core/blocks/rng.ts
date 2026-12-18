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

/** FNV-1a hash of a string: used to seed from text such as the local date. */
export function seedFrom(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h | 0
}

/** Local date as YYYY-MM-DD (the "Lượt ngày" seed). */
export function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
