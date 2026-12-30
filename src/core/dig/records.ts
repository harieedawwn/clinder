// What survives across runs: Sổ bom and the personal bests. No permanent stat upgrades.
import { BOMB_IDS, type BombId } from './bombs'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export interface BombRecord {
  uses: number
  /** Most terrain cells broken by one blast. */
  best: number
}

export interface Records {
  v: 1
  bestScore: number
  biggestPit: number
  /** Play time of the fastest phá đảo, or null. */
  fastestMs: number | null
  /** A key here means the bomb has been discovered. */
  bombs: Partial<Record<BombId, BombRecord>>
}

export const emptyRecords = (): Records => ({ v: 1, bestScore: 0, biggestPit: 0, fastestMs: null, bombs: {} })

/** Call once with the events of each action. Returns a new object. */
export function updateRecords(records: Records, run: RunState, events: readonly DigEvent[]): Records {
  const bombs = { ...records.bombs }
  let fastestMs = records.fastestMs
  const entry = (id: BombId) => (bombs[id] = { ...(bombs[id] ?? { uses: 0, best: 0 }) })
  for (const ev of events) {
    if (ev.e === 'gotBomb') entry(ev.type)
    else if (ev.e === 'exploded') {
      const b = entry(ev.type)
      b.uses++
      b.best = Math.max(b.best, ev.cells.filter((c) => c.broke).length)
    } else if (ev.e === 'phaDao') fastestMs = fastestMs === null ? run.playMs : Math.min(fastestMs, run.playMs)
  }
  return {
    v: 1,
    bestScore: Math.max(records.bestScore, run.score),
    biggestPit: Math.max(records.biggestPit, area(run.world)),
    fastestMs,
    bombs,
  }
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)

/** Stored text → records; anything unreadable counts as nothing recorded. */
export function parseRecords(text: string | null | undefined): Records {
  const out = emptyRecords()
  try {
    const r = JSON.parse(text ?? '') as Partial<Records>
    if (r?.v !== 1) return out
    out.bestScore = count(r.bestScore)
    out.biggestPit = count(r.biggestPit)
    out.fastestMs = typeof r.fastestMs === 'number' && r.fastestMs >= 0 ? r.fastestMs : null
    for (const id of BOMB_IDS) {
      const b = r.bombs?.[id]
      if (b && typeof b === 'object') out.bombs[id] = { uses: count(b.uses), best: count(b.best) }
    }
  } catch {
    // corrupt storage: start a new book
  }
  return out
}
