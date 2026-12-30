// The #/lab/dig playground: the sample set's questions, the four finished bombs in hand, and shortcuts for trying things.
import { BOMBS, type BombId } from '../../core/dig/bombs'
import { MAX_CHARGES } from '../../core/dig/config'
import { poolIds } from '../../core/dig/learn'
import { newRun } from '../../core/dig/run'
import { FLOOR, setCell } from '../../core/dig/terrain'
import type { RunState } from '../../core/dig/types'
import { parse } from '../../core/parse'
import type { Item } from '../../core/types'
import { hasMath, loadRender } from '../../render/rich.svelte'

export const SHOWN: BombId[] = ['tron', 'khoan', 'hoden', 'hatnhan']

export async function sampleItems(): Promise<Map<string, Item>> {
  const base = import.meta.env.BASE_URL
  const index = (await fetch(`${base}samples/index.json`).then((r) => r.json())) as { file: string }[]
  const source = await fetch(`${base}samples/${index[0].file}`).then((r) => r.text())
  await loadRender(hasMath(source))
  const set = parse(source).set
  const ids = new Set(poolIds(set))
  return new Map(set.items.filter((it) => ids.has(it.id)).map((it) => [it.id, it]))
}

export function labRun(ids: string[], seed = (Math.random() * 2 ** 31) | 0): RunState {
  const run = newRun(ids, seed)!
  run.slots = 4
  run.inv = [...SHOWN]
  return run
}

export const refill = (run: RunState): void => {
  run.inv = [...SHOWN]
}

export const charge = (run: RunState): void => {
  run.charges = MAX_CHARGES
  run.energy = 0
}

/** Opens the pit to a rough disc, to see bigger pieces and stronger bombs at once. */
export function widen(run: RunState): void {
  const { w, h, kind } = run.world
  const c = (w - 1) / 2
  const area = kind.reduce((n, k) => n + (k === FLOOR ? 1 : 0), 0)
  const r = Math.min(10.5, Math.sqrt(area / Math.PI) + 1.7)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const wob = Math.sin(Math.atan2(y - c, x - c) * 3 + run.seed) * 0.5
      if (Math.hypot(x - c, y - c) < r + wob && kind[y * w + x] !== FLOOR) setCell(run.world, y * w + x, FLOOR)
    }
}

/** Level up everything, to look at the level 3 models. */
export function maxLevels(run: RunState): void {
  const on = run.levels.tron === 3
  for (const id of Object.keys(BOMBS) as BombId[]) run.levels[id] = on ? 1 : 3
}
