// Test helper: players for the soak runs. "careful" answers 80% right and thinks; "random" answers 25% and does not.
import type { Dir } from './bombs'
import { levelOf, planFor } from './blast'
import { pickContract } from './contracts'
import { isStuck } from './flow'
import { SHAPE_BY_ID } from './pieces'
import { cellIndices, lineMap, occupancy, positions, simulate } from './pit'
import { answer, canBurst, startBurst } from './quiz'
import { int, makeRng, next, type Rng } from './rng'
import { arm, explode, place } from './run'
import { mods } from './perks'
import { buy, choose } from './shop'
import { FLOOR } from './terrain'
import type { DigEvent, RunState } from './types'

export interface Bot {
  kind: 'careful' | 'random'
  rng: Rng
}

export const makeBot = (kind: Bot['kind'], seed: number): Bot => ({ kind, rng: makeRng(seed * 31 + 7) })

/** Spots per piece a bot considers. */
const LOOK = 30

interface Move {
  slot: number
  x: number
  y: number
  value: number
}

function moves(run: RunState): Move[] {
  const occ = occupancy(run.world, run.armed)
  const lines = lineMap(run.world)
  const w = run.world.w
  const out: Move[] = []
  run.tray.forEach((piece, slot) => {
    if (!piece) return
    const cells = SHAPE_BY_ID.get(piece.id)!.cells
    const spots = positions(occ, w, cells)
    const stride = Math.max(1, Math.floor(spots.length / LOOK))
    for (let k = 0; k < spots.length; k += stride) {
      const x = spots[k] % w
      const y = Math.floor(spots[k] / w)
      const at = cellIndices(w, cells, x, y)
      const after = simulate(occ, lines, at)
      // snug spots first: count filled or solid neighbours
      let snug = 0
      for (const c of at) for (const n of [c - 1, c + 1, c - w, c + w]) if (!at.includes(n) && (n < 0 || n >= occ.length || occ[n])) snug++
      out.push({ slot, x, y, value: after.cleared.length * 100 + snug / cells.length + cells.length * 0.1 })
    }
  })
  return out
}

/** The drop that frees and breaks the most. */
function bombSpot(run: RunState, index: number): { at: number; dir: Dir } {
  const type = run.inv[index]
  const m = mods(run)
  let best = { at: -1, dir: 0 as Dir, value: -1 }
  const floor: number[] = []
  for (let i = 0; i < run.world.kind.length; i++) if (run.world.kind[i] === FLOOR && !run.armed.some((b) => b.at === i)) floor.push(i)
  const step = Math.max(1, Math.floor(floor.length / 30))
  for (let k = 0; k < floor.length; k += step) {
    for (const dir of [0, 1, 2, 3] as Dir[]) {
      const plan = planFor(run, type, floor[k], dir, levelOf(run, type), type === 'nhanban' ? run.lastBomb : null, m)
      let value = 0
      for (const [i, d] of plan.hits) value += run.world.kind[i] === FLOOR ? (run.world.ink[i] ? 1 : 0) : Math.min(d, run.world.hp[i])
      if (value > best.value) best = { at: floor[k], dir, value }
    }
  }
  return best
}

/** One decision. Returns the events, or null when the bot has nothing to do (the run is over). */
export function botStep(run: RunState, bot: Bot): DigEvent[] | null {
  if (run.status !== 'playing') return null
  const careful = bot.kind === 'careful'
  if (run.contracts.length) return pickContract(run, int(bot.rng, run.contracts.length))
  if (run.ask) return answer(run, next(bot.rng) < (careful ? 0.8 : 0.25) ? 1 : 0)
  if (run.offer) {
    const pick = careful ? 0 : int(bot.rng, run.offer.choices.length)
    return choose(run, pick, run.inv.length >= run.slots ? int(bot.rng, run.inv.length) : undefined)
  }
  const options = moves(run)
  if (careful) {
    if (canBurst(run) && (run.charges >= 3 || !options.length)) return startBurst(run)
    if (run.coins >= 30 && run.slots < 4) buy(run, 'slot')
    if (run.shelf && run.coins >= 45) buy(run, 'relic')
    const crowded = occupancy(run.world, run.armed).reduce((n, v, i) => n + (v && run.world.kind[i] === FLOOR ? 1 : 0), 0)
    const area = run.world.kind.filter((k) => k === FLOOR).length
    if (run.armed.length) return explode(run)
    if (run.inv.length && (!options.length || crowded / area > 0.35 || run.inv.length >= run.slots)) {
      const spot = bombSpot(run, 0)
      return arm(run, 0, spot.at, spot.dir)
    }
    if (options.length) {
      const best = options.reduce((a, b) => (b.value > a.value ? b : a))
      return place(run, best.slot, best.x, best.y)
    }
    return canBurst(run) ? startBurst(run) : null
  }
  if (canBurst(run) && (!options.length || next(bot.rng) < 0.15)) return startBurst(run)
  if (run.armed.length && (!options.length || next(bot.rng) < 0.5)) return explode(run)
  if (run.inv.length && (!options.length || next(bot.rng) < 0.1)) {
    const floor: number[] = []
    for (let i = 0; i < run.world.kind.length; i++) if (run.world.kind[i] === FLOOR && !run.armed.some((b) => b.at === i)) floor.push(i)
    return arm(run, int(bot.rng, run.inv.length), floor[int(bot.rng, floor.length)], int(bot.rng, 4) as Dir)
  }
  if (options.length) {
    const m = options[int(bot.rng, options.length)]
    return place(run, m.slot, m.x, m.y)
  }
  // nothing to do although the engine says the player is not stuck: a soft lock
  throw new Error(`soft lock (stuck=${isStuck(run)})`)
}
