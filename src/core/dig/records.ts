// What survives across runs: Sổ mỏ and the personal bests. No permanent stat upgrades.
import { BIOME_IDS, type BiomeId } from './biomes'
import { BOMB_IDS, type BombId } from './bombs'
import { FOSSILS } from './config'
import { MAX_DEPTH } from './depth'
import { RELIC_IDS, type RelicId } from './relics'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export interface BombRecord {
  uses: number
  /** Most terrain cells broken by one blast. */
  best: number
}

export interface Best {
  score: number
  /** Play time of the fastest phá đảo, or null. */
  fastestMs: number | null
}

export interface Records {
  v: 1
  bestScore: number
  biggestPit: number
  /** Play time of the fastest phá đảo, or null. */
  fastestMs: number | null
  /** Runs started. */
  runs: number
  /** A key here means the bomb has been discovered. */
  bombs: Partial<Record<BombId, BombRecord>>
  /** Times each relic was found. */
  relics: Partial<Record<RelicId, number>>
  /** Runs started in each mine. */
  biomes: Partial<Record<BiomeId, number>>
  /** Times each kind of fossil was dug up. */
  fossils: number[]
  /** Best result at each Độ sâu. */
  depths: Partial<Record<number, Best>>
  /** Deepest Độ sâu that may be picked. */
  unlocked: number
  daily: { day: string; score: number; won: boolean } | null
}

export const emptyRecords = (): Records => ({
  v: 1, bestScore: 0, biggestPit: 0, fastestMs: null, runs: 0, bombs: {}, relics: {}, biomes: {}, fossils: new Array(FOSSILS).fill(0), depths: {}, unlocked: 0, daily: null,
})

/** A player who has never dug: no start screen, no việc phụ. */
export const isNew = (r: Records): boolean => !r.runs && !r.bestScore && !Object.keys(r.bombs).length

/** Call once when a run starts. */
export function startRecord(records: Records, run: RunState): Records {
  return { ...records, runs: records.runs + 1, biomes: { ...records.biomes, [run.biome]: (records.biomes[run.biome] ?? 0) + 1 } }
}

const faster = (a: number | null, b: number): number => (a === null ? b : Math.min(a, b))

/** Call once with the events of each action. Returns a new object. */
export function updateRecords(records: Records, run: RunState, events: readonly DigEvent[]): Records {
  const out: Records = { ...records, bombs: { ...records.bombs }, relics: { ...records.relics }, fossils: [...records.fossils], depths: { ...records.depths } }
  const entry = (id: BombId) => (out.bombs[id] = { ...(out.bombs[id] ?? { uses: 0, best: 0 }) })
  const depth: Best = { ...(out.depths[run.depth] ?? { score: 0, fastestMs: null }) }
  for (const ev of events) {
    if (ev.e === 'gotBomb') entry(ev.type)
    else if (ev.e === 'relic') out.relics[ev.id] = (out.relics[ev.id] ?? 0) + 1
    else if (ev.e === 'found' && ev.fossil !== undefined) out.fossils[ev.fossil]++
    else if (ev.e === 'merged') entry(ev.type)
    else if (ev.e === 'exploded' && !ev.echo) {
      const b = entry(ev.type)
      b.uses++
      b.best = Math.max(b.best, ev.cells.filter((c) => c.broke).length)
    } else if (ev.e === 'phaDao') {
      out.fastestMs = faster(out.fastestMs, run.playMs)
      depth.fastestMs = faster(depth.fastestMs, run.playMs)
      out.unlocked = Math.max(out.unlocked, Math.min(MAX_DEPTH, run.depth + 1))
    }
  }
  depth.score = Math.max(depth.score, run.score)
  out.depths[run.depth] = depth
  out.bestScore = Math.max(out.bestScore, run.score)
  out.biggestPit = Math.max(out.biggestPit, area(run.world))
  if (run.daily) {
    const same = out.daily?.day === run.daily
    out.daily = { day: run.daily, score: Math.max(same ? out.daily!.score : 0, run.score), won: run.won || (same && out.daily!.won) }
  }
  return out
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)
const time = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null)

/** Stored text → records; anything unreadable counts as nothing recorded. */
export function parseRecords(text: string | null | undefined): Records {
  const out = emptyRecords()
  try {
    const r = JSON.parse(text ?? '') as Partial<Records>
    if (r?.v !== 1) return out
    out.bestScore = count(r.bestScore)
    out.biggestPit = count(r.biggestPit)
    out.fastestMs = time(r.fastestMs)
    out.runs = count(r.runs)
    for (const id of BOMB_IDS) {
      const b = r.bombs?.[id]
      if (b && typeof b === 'object') out.bombs[id] = { uses: count(b.uses), best: count(b.best) }
    }
    for (const id of RELIC_IDS) if (count(r.relics?.[id])) out.relics[id] = count(r.relics![id])
    for (const id of BIOME_IDS) if (count(r.biomes?.[id])) out.biomes[id] = count(r.biomes![id])
    out.fossils = out.fossils.map((_, k) => count(r.fossils?.[k]))
    for (let d = 0; d <= MAX_DEPTH; d++) {
      const best = r.depths?.[d]
      if (best && typeof best === 'object') out.depths[d] = { score: count(best.score), fastestMs: time(best.fastestMs) }
    }
    out.unlocked = Math.min(MAX_DEPTH, count(r.unlocked))
    const day = r.daily
    if (day && typeof day.day === 'string') out.daily = { day: day.day, score: count(day.score), won: day.won === true }
  } catch {
    // corrupt storage: start a new book
  }
  return out
}
