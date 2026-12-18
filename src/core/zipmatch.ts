// Matching pictures that came with a set (zip or several dropped files) to `![](anh:…)` references (docs/phases/P29).
// References may name a file (`anh:hinh-3-2.png`) or a number (`anh:2`); named ones are rewritten to `anh:N`.

const REF = /\(anh:([^)@\s]+)(@[^)\s]*)?\)/g
export const PIC_EXT = /\.(?:jpe?g|png|webp|gif)$/i

export interface MatchResult {
  /** Text with every matched reference rewritten to `anh:N`. */
  text: string
  /** picture number → index into the `names` array. */
  assign: Map<number, number>
  /** File names that no reference used. */
  unused: string[]
  /** Reference names (or numbers) with no picture. */
  missing: string[]
}

const base = (n: string) => n.split('/').pop() ?? n
const stem = (n: string) => base(n).replace(PIC_EXT, '').toLowerCase()
const digitRuns = (s: string): number[] => (s.match(/\d+/g) ?? []).map(Number)
const byName = (names: string[]) => (a: number, b: number) => base(names[a]).localeCompare(base(names[b]), 'en', { numeric: true })

export function matchPictures(text: string, names: string[]): MatchResult {
  const used = new Set<number>()
  const assign = new Map<number, number>()
  const refs = [...text.matchAll(REF)].map((m) => m[1])
  const numeric = new Set(refs.filter((r) => /^\d+$/.test(r)).map(Number))
  const rewrite = new Map<string, number>()
  const missing: string[] = []
  let next = 1
  const fresh = () => {
    while (numeric.has(next) || assign.has(next)) next++
    return next
  }

  // 1. named references
  for (const r of new Set(refs.filter((x) => !/^\d+$/.test(x)))) {
    const want = r.toLowerCase()
    const wantStem = want.replace(PIC_EXT, '')
    const idx = names.findIndex((n, i) => !used.has(i) && (base(n).toLowerCase() === want || stem(n) === wantStem))
    const shared = [...rewrite].find(([k]) => k.replace(PIC_EXT, '').toLowerCase() === wantStem)
    if (shared) { rewrite.set(r, shared[1]); continue }
    if (idx < 0) { missing.push(r); continue }
    used.add(idx)
    const n = fresh()
    assign.set(n, idx)
    rewrite.set(r, n)
  }

  // 2. numeric references → a file whose name holds that number
  const order = names.map((_, i) => i).sort(byName(names))
  for (const n of [...numeric].sort((a, b) => a - b)) {
    if (assign.has(n)) continue
    const hit = order.find((i) => !used.has(i) && digitRuns(stem(names[i])).includes(n))
    if (hit !== undefined) { used.add(hit); assign.set(n, hit) }
  }

  // 3. still-missing numbers ← unnumbered pictures, in name order
  for (const n of [...numeric].sort((a, b) => a - b)) {
    if (assign.has(n)) continue
    const hit = order.find((i) => !used.has(i) && digitRuns(stem(names[i])).length === 0)
    if (hit !== undefined) { used.add(hit); assign.set(n, hit) }
    else missing.push(String(n))
  }

  const out = text.replace(REF, (all, r: string, crop?: string) => {
    const n = rewrite.get(r)
    return n === undefined ? all : `(anh:${n}${crop ?? ''})`
  })
  return { text: out, assign, unused: names.filter((_, i) => !used.has(i)).map(base), missing }
}
