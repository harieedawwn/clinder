// The learning engine (spec §4): an in-run Leitner system that decides which question comes next.
import { MIN_ITEMS } from './config'
import { int, next, shuffleInPlace, weighted, type Rng } from './rng'
import type { QuizSet } from '../types'

export type Order = 'smart' | 'seq' | 'random'

export interface Memory {
  /** 0–3. */
  box: number
  /** Turn from which the item is due again. */
  due: number
  wrong: number
  seen: number
  /** Turn of the first unhinted right answer of the current streak, or -1. */
  since: number
  mastered: boolean
}

export interface LearnState {
  order: Order
  /** Item ids in set order. */
  ids: string[]
  mem: Record<string, Memory>
  /** Questions answered in this run. */
  turn: number
  /** Theo thứ tự: next position. */
  cursor: number
  /** Ngẫu nhiên: ids left in the current round. */
  bag: string[]
  /** Last asked ids, newest last. */
  recent: string[]
}

const POOL = new Set(['mcq', 'tf', 'short', 'cloze', 'order'])

/** The items a run can ask: never note-bound ones, they need their note beside them. */
export const poolIds = (set: QuizSet): string[] => set.items.filter((it) => POOL.has(it.kind) && !it.noteId).map((it) => it.id)

export const playable = (set: QuizSet): boolean => poolIds(set).length >= MIN_ITEMS

const fresh = (): Memory => ({ box: 0, due: 0, wrong: 0, seen: 0, since: -1, mastered: false })

export function newLearn(ids: readonly string[], order: Order = 'smart'): LearnState {
  return { order, ids: [...ids], mem: Object.fromEntries(ids.map((id) => [id, fresh()])), turn: 0, cursor: 0, bag: [], recent: [] }
}

/** The set was edited since the run was saved: forget removed items, add new ones. */
export function reconcile(state: LearnState, ids: readonly string[]): void {
  state.mem = Object.fromEntries(ids.map((id) => [id, state.mem[id] ?? fresh()]))
  state.ids = [...ids]
  state.bag = state.bag.filter((id) => id in state.mem)
  state.recent = state.recent.filter((id) => id in state.mem)
  state.cursor %= Math.max(1, ids.length)
}

/** How many of the latest questions an item may not be repeated within. */
const gapLimit = (n: number) => Math.min(2, n - 1)

function weight(m: Memory): number {
  if (m.mastered) return 0.3
  if (!m.seen) return 3
  return [6, 3, 1.5, 0.7][m.box] * (1 + 0.25 * Math.min(m.wrong, 4))
}

function smart(state: LearnState, rng: Rng, skip: ReadonlySet<string>): string {
  const missed = (id: string) => state.mem[id].seen > 0 && state.mem[id].box === 0
  const open = state.ids.filter((id) => !skip.has(id))
  const due = open.filter((id) => state.mem[id].due <= state.turn)
  // a missed item whose gap is over comes first, the one waiting longest
  const wrong = due.filter(missed).sort((a, b) => state.mem[a].due - state.mem[b].due)
  const dueOthers = due.filter((id) => !missed(id))
  const others = dueOthers.length ? dueOthers : open.filter((id) => !missed(id))
  // but never three misses in a row, or a few hard items would crowd out the rest of the set
  const missesInARow = state.recent.length >= 2 && state.recent.slice(-2).every(missed)
  if (wrong.length && (!missesInARow || !others.length)) return wrong[0]
  const list = others.length ? others : open
  return list[weighted(rng, list.map((id) => weight(state.mem[id])))]
}

/** Picks the next question and records it as asked. `avoid` = already used in this burst. */
export function pickItem(state: LearnState, rng: Rng, avoid: readonly string[] = []): string {
  const n = state.ids.length
  const gap = gapLimit(n)
  const skip = new Set(gap > 0 ? state.recent.slice(-gap) : [])
  for (const id of avoid) if (skip.size < n - 1) skip.add(id)
  let id: string
  if (state.order === 'seq') {
    id = state.ids[state.cursor % n]
    state.cursor = (state.cursor + 1) % n
  } else if (state.order === 'random') {
    if (!state.bag.length) state.bag = shuffleInPlace(rng, [...state.ids])
    let k = state.bag.findIndex((x) => !skip.has(x))
    if (k < 0) k = 0
    id = state.bag.splice(k, 1)[0]
  } else id = smart(state, rng, skip)
  state.recent = [...state.recent, id].slice(-4)
  return id
}

/** A hinted right answer counts as right but moves nothing up. */
export function recordAnswer(state: LearnState, rng: Rng, id: string, right: boolean, hinted: boolean): void {
  const m = state.mem[id]
  if (!m) return
  const turn = ++state.turn
  m.seen++
  if (!right) {
    m.box = 0
    m.wrong++
    m.since = -1
    m.mastered = false
    m.due = turn + 2 + int(rng, 3)
    return
  }
  if (!hinted) {
    m.box = Math.min(3, m.box + 1)
    if (m.since < 0) m.since = turn
    else if (turn - m.since - 1 >= 3) m.mastered = true
  }
  m.due = turn + [4, 6, 11, 22][m.box] + int(rng, 3)
}

export const masteredCount = (state: LearnState): number => state.ids.filter((id) => state.mem[id].mastered).length

/** Mastered items needed for phá đảo: 90%, or all of them in a set under 10. */
export const masteryTarget = (n: number): number => (n < 10 ? n : Math.ceil(n * 0.9))

export const isComplete = (state: LearnState): boolean => masteredCount(state) >= masteryTarget(state.ids.length)
