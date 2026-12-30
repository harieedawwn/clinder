// Detonation: one bomb at a time, in chain order, against the world as the earlier blasts left it.
import { planBomb, type BombId, type Clone, type Dir, type Lv, type Plan } from './bombs'
import { chainMult, COINS, MAX_TIER } from './config'
import { progress } from './contracts'
import { gainEnergy } from './energy'
import { mods, type Mods } from './perks'
import { pay } from './loot'
import { newTally, settleBreaks, strike } from './strike'
import { CORE, FLOOR, ICE, isChest, METAL, ORE, VEIN } from './terrain'
import { BOMBS } from './bombs'
import type { Armed, DigEvent, RunState } from './types'

export interface Fuse {
  bomb: Armed
  /** Its own timer ran out: double damage. */
  timed?: boolean
  /** Ngòi kép: the second, half-strength blast. */
  echo?: boolean
  /** Gương: Nhân bản's second copy, of the same bomb as the first. */
  again?: Clone
  /** Set on a fuse that already had its chance to form a Tổ ong. */
  merged?: boolean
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

/** La bàn: the chest nearest to the rocket. */
function nearestChest(run: RunState, from: number): number | undefined {
  const { w, find, kind } = run.world
  let best: number | undefined
  let dist = Infinity
  for (let i = 0; i < find.length; i++) {
    if (!isChest(find[i]) || kind[i] === FLOOR) continue
    const d = Math.hypot((i % w) - (from % w), Math.floor(i / w) - Math.floor(from / w))
    if (d < dist) {
      dist = d
      best = i
    }
  }
  return best
}

/** The exact blast of a bomb in this run; the preview and the detonation both use it. */
export function planFor(run: RunState, type: BombId, at: number, dir: Dir, lv: Lv = levelOf(run, type), copy: Clone | null = type === 'nhanban' ? run.lastBomb : null, m: Mods = mods(run)): Plan {
  const ctx = { far: run.biome === 'bang', bounceUp: m.bounceUp ? 1 : 0, target: m.homing && (copy?.id ?? type) === 'tenlua' ? nearestChest(run, at) : undefined }
  return planBomb(run.world, type, at, dir, lv, copy, ctx)
}

/** Kính lúp: the coins a blast would dig up from here (before chain and coin modifiers). */
export function previewCoins(run: RunState, plan: Plan): number {
  const m = mods(run)
  const { kind, hp, find } = run.world
  let sum = 0
  for (const [i, dmg] of plan.hits) {
    if (kind[i] === FLOOR || dmg < hp[i]) continue
    if (kind[i] === ORE) sum += Math.round(COINS.ore * (plan.oreMult ?? 1) * m.oreCoins)
    if (kind[i] === CORE) sum += COINS.core
    if (find[i] === VEIN) sum += COINS.vein
    sum += plan.crystal ?? 0
  }
  return Math.round(sum * m.coins)
}

/** One representative bomb per tier, for a Tổ ong. */
const HIVE: Record<number, BombId> = { 2: 'chuthap', 3: 'nhiet', 4: 'hoden', 5: 'hatnhan' }

/** Tổ ong: two other bombs that touch this one and each other join it into one bomb a tier higher. */
function hive(run: RunState, queue: Fuse[], k: number, events: DigEvent[]): void {
  const me = queue[k].bomb
  const w = run.world.w
  const near = [...queue.slice(k + 1).filter((f) => !f.echo && !f.again).map((f) => f.bomb), ...run.armed].filter((b) => distance(w, b.at, me.at) === 1)
  for (let a = 0; a < near.length; a++) {
    const b = near.slice(a + 1).find((x) => distance(w, x.at, near[a].at) === 1)
    if (!b) continue
    const pair = [near[a], b]
    const top = Math.max(...[me, ...pair].map((x) => BOMBS[x.type].tier))
    const type = HIVE[Math.min(MAX_TIER, top + 1)]
    const timed = queue[k].timed || queue.slice(k + 1).some((f) => pair.includes(f.bomb) && f.timed)
    run.armed = run.armed.filter((x) => !pair.includes(x))
    for (let j = queue.length - 1; j > k; j--) if (pair.includes(queue[j].bomb)) queue.splice(j, 1)
    queue[k] = { bomb: { type, at: me.at, dir: me.dir }, timed, merged: true }
    events.push({ e: 'merged', at: me.at, parts: pair.map((x) => x.at), type })
    return
  }
}

export function detonate(run: RunState, queue: Fuse[], events: DigEvent[]): void {
  const world = run.world
  /** Bombs set off so far: echoes and second copies ride on their bomb's link. */
  let links = 0
  for (let k = 0; k < queue.length; k++) {
    let m = mods(run)
    if (m.honeycomb && !queue[k].echo && !queue[k].again && !queue[k].merged) hive(run, queue, k, events)
    const fuse = queue[k]
    const { bomb, timed, echo } = fuse
    const extra = !!echo || !!fuse.again
    const chain = extra ? Math.max(0, links - 1) : links++
    const lv = levelOf(run, bomb.type)
    const copy = bomb.type === 'nhanban' ? (fuse.again ?? run.lastBomb) : null
    const plan = planFor(run, bomb.type, bomb.at, bomb.dir, lv, copy, m)

    const t = newTally()
    const power = (kind: number) => (plan.hot && (kind === ICE || kind === METAL) ? 3 : 1) * (timed ? m.timedPower : 1)
    const iced: number[] = []
    for (const [i, dmg] of plan.hits) {
      // half strength: odd damage rounds up on every other cell
      const d = echo ? Math.floor(dmg / 2) + (dmg % 2 && (i + Math.floor(i / world.w)) % 2 === 0 ? 1 : 0) : dmg
      if (echo && dmg > 0 && d === 0) continue
      if (world.kind[i] === ICE && d > 0) iced.push(i)
      strike(run, i, d, t, { power, oreMult: plan.oreMult, crystal: plan.crystal }, m)
    }

    const reach = plan.reach ?? -1
    const touches = (at: number) => plan.hits.has(at) || distance(world.w, at, bomb.at) <= reach || (m.coldChain && iced.some((i) => distance(world.w, i, at) <= 1))
    for (const next of takeArmed(run, touches, bomb.at)) queue.push({ bomb: next })

    const mult = chainMult(chain && chain + m.links)
    const paid = Math.round(t.coins * mult * m.coins)
    events.push({
      e: 'exploded', type: bomb.type, shape: copy ? copy.id : bomb.type, lv, at: bomb.at, dir: bomb.dir,
      chain, centres: plan.centres, cells: t.cells, layersPeeled: t.peeled, coins: paid,
      ...(echo ? { echo: true } : {}), ...(plan.bounces ? { bounces: plan.bounces } : {}),
    })
    if (paid) {
      run.coins += paid
      events.push({ e: 'coins', amount: paid, from: chain ? 'chain' : 'ore' })
    }
    gainEnergy(run, (t.blocks + chain) * mult, events)
    for (const next of settleBreaks(run, t, events)) queue.push({ bomb: next })

    // relics found by this very blast already count for what follows
    m = mods(run)
    const after: Fuse[] = []
    if (m.echo && !echo) after.push({ ...fuse, echo: true })
    if (m.twin && bomb.type === 'nhanban' && copy && !fuse.again && !echo) after.push({ bomb, timed, again: copy })
    queue.splice(k + 1, 0, ...after)

    if (bomb.type !== 'nhanban') run.lastBomb = { id: bomb.type, lv }
    if (!extra) {
      run.stats.bombs++
      run.stats.bestChain = Math.max(run.stats.bestChain, chain + 1)
      if (chain + 1 >= 3) progress(run, 'chain', 1, events)
    }
    run.score += t.broken.length * 5 + t.peeled + t.blocks * 2 + paid
  }
}

/** Núi lửa: the lava left by earlier blows goes off. */
export function erupt(run: RunState, events: DigEvent[]): Fuse[] {
  const lava = run.world.lava
  if (!lava.length) return []
  run.world.lava = []
  const { w, h } = run.world
  const hits = new Set<number>()
  for (const i of lava) {
    const x = i % w
    const y = Math.floor(i / w)
    hits.add(i)
    if (x > 0) hits.add(i - 1)
    if (x < w - 1) hits.add(i + 1)
    if (y > 0) hits.add(i - w)
    if (y < h - 1) hits.add(i + w)
  }
  const t = newTally()
  for (const i of hits) strike(run, i, 1, t, { noLava: true })
  const queue = takeArmed(run, (at) => hits.has(at)).map((bomb) => ({ bomb }) as Fuse)
  events.push({ e: 'erupted', centres: lava, cells: t.cells })
  pay(run, t.coins, 'ore', events)
  gainEnergy(run, t.blocks, events)
  for (const bomb of settleBreaks(run, t, events)) queue.push({ bomb })
  run.score += t.broken.length * 5 + t.peeled + t.blocks * 2
  return queue
}
