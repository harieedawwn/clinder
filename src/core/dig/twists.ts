// What a mine does by itself after the player's move (spec §8).
import { SAND_INK } from './config'
import { int } from './rng'
import { FLOOR, MUSH, NOTHING, SAND, setCell } from './terrain'
import type { DigEvent, RunState } from './types'

/** Rừng nấm: placements between two new mushrooms. */
export const REGROW_EVERY = 8

const around = (w: number, n: number, i: number): number[] =>
  [i % w > 0 ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((c) => c >= 0 && c < n)

/** Sa mạc: a blast beside sand at the pit's edge makes it slide, filling one cell. Returns that cell, or -1. */
export function collapse(run: RunState, hits: ReadonlySet<number>, events: DigEvent[]): number {
  if (run.biome !== 'samac' || !hits.size) return -1
  const { w, kind, ink } = run.world
  const n = kind.length
  const shaken = (i: number) => kind[i] === SAND && [i, ...around(w, n, i), i - w - 1, i - w + 1, i + w - 1, i + w + 1].some((c) => hits.has(c))
  const open: [number, number][] = []
  for (let i = 0; i < n; i++) {
    if (kind[i] !== FLOOR || ink[i] || run.armed.some((b) => b.at === i)) continue
    const from = around(w, n, i).find(shaken)
    if (from !== undefined) open.push([i, from])
  }
  if (!open.length) return -1
  const [at, from] = open[int(run.rng, open.length)]
  ink[at] = SAND_INK
  events.push({ e: 'collapsed', from, at })
  return at
}

/** Rừng nấm: now and then a mushroom comes back on the rock at the pit's edge (never on the floor itself). */
export function regrow(run: RunState, events: DigEvent[]): void {
  if (run.biome !== 'nam' || run.stats.placed % REGROW_EVERY) return
  const { w, kind, find } = run.world
  const rim: number[] = []
  for (let i = 0; i < kind.length; i++) {
    if (kind[i] === FLOOR || kind[i] === MUSH || find[i] !== NOTHING) continue
    if (around(w, kind.length, i).some((c) => kind[c] === FLOOR)) rim.push(i)
  }
  if (!rim.length) return
  const at = rim[int(run.rng, rim.length)]
  setCell(run.world, at, MUSH)
  events.push({ e: 'regrown', at })
}
