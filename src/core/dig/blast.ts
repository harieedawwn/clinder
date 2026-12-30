// Detonation: one bomb at a time, in chain order, against the world as the earlier blasts left it.
import { planBomb, type Lv } from './bombs'
import { chainMult, COINS } from './config'
import { gainEnergy } from './energy'
import { CORE, FLOOR, ICE, METAL, ORE } from './terrain'
import type { Armed, DigEvent, HitCell, RunState } from './types'

export interface Fuse {
  bomb: Armed
  /** Its own timer ran out: double damage. */
  timed?: boolean
}

const distance = (w: number, a: number, b: number) => Math.max(Math.abs((a % w) - (b % w)), Math.abs(Math.floor(a / w) - Math.floor(b / w)))

/** Takes the armed bombs standing on `cells` off the board, nearest to `from` first. */
export function takeArmed(run: RunState, test: (at: number) => boolean, from?: number): Armed[] {
  const found = run.armed.filter((b) => test(b.at))
  if (!found.length) return found
  run.armed = run.armed.filter((b) => !found.includes(b))
  if (from !== undefined) found.sort((a, b) => distance(run.world.w, a.at, from) - distance(run.world.w, b.at, from) || a.at - b.at)
  return found
}

export const levelOf = (run: RunState, type: Armed['type']): Lv => ((run.levels[type] ?? 1) - 1) as Lv

export function detonate(run: RunState, queue: Fuse[], events: DigEvent[]): void {
  const world = run.world
  for (let chain = 0; chain < queue.length; chain++) {
    const { bomb, timed } = queue[chain]
    const lv = levelOf(run, bomb.type)
    const copy = bomb.type === 'nhanban' ? run.lastBomb : null
    const plan = planBomb(world, bomb.type, bomb.at, bomb.dir, lv, copy)
    const cells: HitCell[] = []
    let coins = 0
    let blocks = 0
    let broken = 0
    let peeledSum = 0
    for (const [i, dmg] of plan.hits) {
      const kind = world.kind[i]
      if (kind === FLOOR) {
        const ink = world.ink[i]
        if (ink) blocks++
        world.ink[i] = 0
        cells.push({ i, kind, peeled: 0, broke: false, ink })
        continue
      }
      if (dmg <= 0) continue
      const power = (plan.hot && (kind === ICE || kind === METAL) ? 3 : 1) * (timed ? 2 : 1)
      const peeled = Math.min(world.hp[i], dmg * power)
      world.hp[i] -= peeled
      peeledSum += peeled
      const broke = world.hp[i] === 0
      if (broke) {
        world.kind[i] = FLOOR
        broken++
        if (kind === ORE) coins += COINS.ore * (plan.oreMult ?? 1)
        if (kind === CORE) coins += COINS.core
        coins += plan.crystal ?? 0
      }
      cells.push({ i, kind, peeled, broke, ink: 0 })
    }

    const reach = plan.reach ?? -1
    for (const next of takeArmed(run, (at) => plan.hits.has(at) || distance(world.w, at, bomb.at) <= reach, bomb.at)) {
      queue.push({ bomb: next })
    }

    const mult = chainMult(chain)
    const paid = Math.round(coins * mult)
    events.push({
      e: 'exploded', type: bomb.type, shape: copy ? copy.id : bomb.type, lv, at: bomb.at, dir: bomb.dir,
      chain, centres: plan.centres, cells, layersPeeled: peeledSum, coins: paid,
    })
    if (paid) {
      run.coins += paid
      events.push({ e: 'coins', amount: paid, from: chain ? 'chain' : 'ore' })
    }
    gainEnergy(run, (blocks + chain) * mult, events)

    if (bomb.type !== 'nhanban') run.lastBomb = { id: bomb.type, lv }
    run.stats.bombs++
    run.stats.broken += broken
    run.stats.bestChain = Math.max(run.stats.bestChain, chain + 1)
    run.score += broken * 5 + peeledSum + blocks * 2 + paid
  }
}
