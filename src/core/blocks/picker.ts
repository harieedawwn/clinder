// Which question to ask next in Xếp khối: unseen / wrong first.
import { shuffle } from '../shuffle'

/** Item ids in play order: never answered first, then previously wrong (< 1), then the rest; shuffled within each group. */
export function pickOrder(ids: readonly string[], results: Readonly<Record<string, number>>, seed: number): string[] {
  const unseen = ids.filter((id) => results[id] === undefined)
  const wrong = ids.filter((id) => results[id] !== undefined && results[id] < 1)
  const rest = ids.filter((id) => results[id] !== undefined && results[id] >= 1)
  return [...shuffle(unseen, seed), ...shuffle(wrong, seed + 1), ...shuffle(rest, seed + 2)]
}

export interface NextOpts<T> {
  /** Prefer items the learner got wrong before (earlier runs or this one). */
  prefer?: 'wrong'
  /** Hard filter (falls back to any item only when nothing else is left in a refilled queue). */
  pred?: (t: T) => boolean
}

/** Hands out items one at a time: unseen / wrong first; when exhausted, cycles this run's misses, then the rest. */
export class Picker<T extends { id: string }> {
  private queue: T[]
  private round = 0
  private last = ''
  private readonly missed = new Set<string>()
  private readonly all: T[]

  constructor(
    items: readonly T[],
    private readonly results: Readonly<Record<string, number>>,
    private readonly seed: number,
  ) {
    this.all = items.slice()
    const byId = new Map(items.map((t) => [t.id, t]))
    this.queue = pickOrder(items.map((t) => t.id), results, seed).map((id) => byId.get(id)!)
  }

  /** Record a wrong answer: it comes back first when the queue refills. */
  miss(id: string): void {
    this.missed.add(id)
  }

  private wrongBefore(t: T): boolean {
    const r = this.results[t.id]
    return this.missed.has(t.id) || (r !== undefined && r < 1)
  }

  private take(opts: NextOpts<T>): T | undefined {
    const ok = (t: T) => t.id !== this.last && (opts.pred?.(t) ?? true)
    let i = opts.prefer === 'wrong' ? this.queue.findIndex((t) => ok(t) && this.wrongBefore(t)) : -1
    if (i < 0) i = this.queue.findIndex(ok)
    return i < 0 ? undefined : this.queue.splice(i, 1)[0]
  }

  private refill(): void {
    this.round++
    const wrong = this.all.filter((t) => this.missed.has(t.id))
    const rest = this.all.filter((t) => !this.missed.has(t.id))
    const s = this.seed + this.round * 7919
    this.queue = [...shuffle(wrong, s), ...shuffle(rest, s + 1)]
  }

  next(opts: NextOpts<T> = {}): T | undefined {
    let t = this.take(opts)
    for (let tries = 0; !t && tries < 2; tries++) {
      this.refill()
      t = this.take(opts)
    }
    // A predicate nothing satisfies (e.g. "different difficulty"): relax it rather than stall the run.
    if (!t && opts.pred) t = this.take({ prefer: opts.prefer })
    if (t) this.last = t.id
    return t
  }

  /** Rough difficulty bucket for "Đổi câu": 0 = answered right before, 1 = unseen, 2 = got wrong before. */
  difficulty(t: T): 0 | 1 | 2 {
    if (this.wrongBefore(t)) return 2
    return this.results[t.id] === undefined ? 1 : 0
  }
}
