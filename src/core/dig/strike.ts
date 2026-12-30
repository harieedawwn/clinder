// One cell taking damage, wherever it comes from: blasts, lava, seeping cracks. Everything that depends on a cell
// breaking (coins, lava, sprouts, buried things) is decided here.
import { COINS } from './config'
import { count } from './contracts'
import { unearth } from './loot'
import { mods, type Mods } from './perks'
import { next } from './rng'
import { CORE, DIRT, FLOOR, HOT, LAYERS, METAL, ORE, SAND } from './terrain'
import type { Armed, DigEvent, HitCell, RunState } from './types'

export interface Tally {
  cells: HitCell[]
  /** Coins before multipliers of the chain. */
  coins: number
  /** Placed blocks blown away. */
  blocks: number
  broken: number[]
  peeled: number
}

export const newTally = (): Tally => ({ cells: [], coins: 0, blocks: 0, broken: [], peeled: 0 })

export interface Blow {
  /** ×3 on metal and ice, ×timedPower on a timer that ran out: already multiplied in by the caller per cell. */
  power?: (kind: number) => number
  oreMult?: number
  /** Coins for every terrain cell broken. */
  crystal?: number
  /** Lava itself leaves none behind. */
  noLava?: boolean
}

export function strike(run: RunState, i: number, dmg: number, t: Tally, blow: Blow = {}, m: Mods = mods(run)): void {
  const world = run.world
  const kind = world.kind[i]
  if (kind === FLOOR) {
    const ink = world.ink[i]
    if (ink) t.blocks++
    world.ink[i] = 0
    t.cells.push({ i, kind, peeled: 0, broke: false, ink })
    return
  }
  if (m.soften && (kind === DIRT || kind === SAND)) dmg += 1
  if (dmg <= 0) return
  let power = blow.power?.(kind) ?? 1
  if (m.hammer && kind === METAL && world.hp[i] === LAYERS[METAL]) power *= 2
  const peeled = Math.min(world.hp[i], Math.round(dmg * power))
  world.hp[i] -= peeled
  t.peeled += peeled
  const broke = world.hp[i] === 0
  t.cells.push({ i, kind, peeled, broke, ink: 0 })
  if (!broke) return
  world.kind[i] = FLOOR
  t.broken.push(i)
  if (kind === ORE) t.coins += Math.round(COINS.ore * (blow.oreMult ?? 1) * m.oreCoins)
  if (kind === CORE) t.coins += COINS.core
  t.coins += blow.crystal ?? 0
  if (kind === HOT && !blow.noLava) world.lava.push(i)
  if (m.seeds && next(run.rng) < 0.15) t.coins += COINS.sprout
}

/** After the cells of one blow: the buried things open (bombs come back to the caller) and the contract counts. */
export function settleBreaks(run: RunState, t: Tally, events: DigEvent[]): Armed[] {
  for (const c of t.cells) {
    if (!c.broke) continue
    if (c.kind === ORE) count(run, 'ore', events)
    if (run.contract?.id === 'corner' && c.i === run.contract.at) count(run, 'corner', events)
  }
  run.stats.broken += t.broken.length
  return unearth(run, t.broken, events)
}
