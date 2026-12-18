// Thử thách v2 (docs/spec/games.md §1–2): shared pure helpers for the three games. Views only draw and time.
import { seedFrom, shuffle } from './shuffle'
import type { ClozeItem, Item, McqItem, OrderItem, QuizSet, ShortItem, TfItem } from './types'

export type DrawItem = McqItem | TfItem | ShortItem | ClozeItem | OrderItem

/** Kinds Leo thang and Rút thẻ may draw. */
const WIDE = new Set(['mcq', 'tf', 'short', 'cloze', 'order'])

/** Items usable by Leo thang / Rút thẻ (note-bound items need their note, so they are left out). */
export const wideItems = (set: QuizSet): DrawItem[] => set.items.filter((it): it is DrawItem => WIDE.has(it.kind) && !it.noteId)

/** Items usable by Ba chặng: one-tap kinds only (single-answer mcq, tf). */
export const timedItems = (set: QuizSet): DrawItem[] => wideItems(set).filter((it) => it.kind === 'tf' || (it.kind === 'mcq' && !it.multi))

export const MIN_LADDER = 10
export const FULL_LADDER = 12
export const MIN_STAGES = 10
export const FULL_STAGES = 12
export const MIN_CARDS = 10

export interface ChallengeCounts {
  wide: number
  timed: number
  ladder: boolean
  stages: boolean
  cards: boolean
}

export function challengeCounts(set: QuizSet): ChallengeCounts {
  const wide = wideItems(set).length
  const timed = timedItems(set).length
  return { wide, timed, ladder: wide >= MIN_LADDER, stages: timed >= MIN_STAGES, cards: wide >= MIN_CARDS }
}

/** Using "Gợi ý" halves the points of that item. */
export const halve = (points: number, hinted: boolean): number => (hinted ? Math.floor(points / 2) : points)

/** Full-credit only: partial answers count as wrong in every game. */
export const isRight = (score: number): boolean => score >= 1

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

/** "Bỏ hai": a copy of a mcq with two wrong options removed, or null when fewer than three wrong options exist. */
export function withoutTwoWrong(item: McqItem, seed: number): McqItem | null {
  const wrong = item.options.map((o, i) => (o.correct ? -1 : i)).filter((i) => i >= 0)
  if (wrong.length < 3) return null
  const drop = new Set(shuffle(wrong, seedFrom(`${seed}:${item.id}:50`)).slice(0, 2))
  return { ...item, options: item.options.filter((_, i) => !drop.has(i)) }
}

/** A seeded RNG for a game run. */
export const runSeed = (setId: string, n: number): number => seedFrom(`${setId}:${n}`)

/** Mean score per item over every answer given in a game. */
export function itemScores(answers: readonly { itemId: string; ok: boolean }[]): Record<string, number> {
  const sum: Record<string, [number, number]> = {}
  for (const a of answers) {
    const s = (sum[a.itemId] ??= [0, 0])
    s[0] += a.ok ? 1 : 0
    s[1]++
  }
  return Object.fromEntries(Object.entries(sum).map(([k, [g, n]]) => [k, g / n]))
}

/** Ids of the items missed at least once, in first-miss order. */
export const missedIds = (answers: readonly { itemId: string; ok: boolean }[]): string[] => [...new Set(answers.filter((a) => !a.ok).map((a) => a.itemId))]

export type { Item }
