// One run: create it, place pieces, arm and set off bombs. Actions mutate the plain state and return the
// events the renderer animates, or null when the move is not allowed (state untouched).
import type { BiomeId } from './biomes'
import { BOMBS, type Dir, type Plan } from './bombs'
import { detonate, erupt, planFor, takeArmed, type Fuse } from './blast'
import { COINS, MIN_ITEMS, RESCUES, SLOTS0, TIMER } from './config'
import { offerContracts, progress } from './contracts'
import { DEPTH } from './depth'
import { gainEnergy } from './energy'
import { anyFits, dealTray, settle } from './flow'
import { genWorld } from './gen'
import { newLearn, type Order } from './learn'
import { pay } from './loot'
import { mods } from './perks'
import { SHAPE_BY_ID } from './pieces'
import { canPlace, cellIndices, fullRuns, lineMap, occupancy, type Lines } from './pit'
import { makeRng } from './rng'
import { newTally, settleBreaks, strike } from './strike'
import type { StyleId } from './styles'
import { FLOOR } from './terrain'
import { collapse, regrow } from './twists'
import type { DigEvent, RunState } from './types'

export interface Setup {
  biome?: BiomeId
  style?: StyleId | null
  depth?: number
  daily?: string | null
  /** Offer a việc phụ (not on a player's first run). */
  contract?: boolean
}

/** `ids` = poolIds(set). Null when the set is too small to play. */
export function newRun(ids: readonly string[], seed: number, order: Order = 'smart', setup: Setup = {}): RunState | null {
  if (ids.length < MIN_ITEMS) return null
  const { biome = 'doico', style = null, depth = 0, daily = null, contract = false } = setup
  const run: RunState = {
    v: 2, seed: seed | 0, rng: makeRng(seed), biome, style, depth, daily, relics: [], shelf: null, rescues: 0, contracts: [], contract: null,
    dealt: 0, owed: [], world: undefined as unknown as RunState['world'], armed: [], inv: [], slots: SLOTS0, levels: {},
    tray: [], bags: {}, recent: [], energy: 0, charges: 0, boost: 0, coins: 0, rerolls: 0,
    combo: 0, streak: 0, dry: 0, learn: newLearn(ids, order), ask: null, offer: null, picks: 0,
    lastBomb: null, rescued: false, status: 'playing', won: false, score: 0, playMs: 0,
    stats: { placed: 0, lines: 0, bombs: 0, broken: 0, chests: 0, bestChain: 0, bestStreak: 0, questions: 0 },
  }
  const m = mods(run)
  const gen = DEPTH.slice(0, depth).reduce((g, d) => ({ ...g, ...d.gen }), { hard: 0, poor: false })
  run.world = genWorld(seed, { biome, chests: m.chests, ...gen })
  run.slots = SLOTS0 + m.slots
  run.rescues = m.oneRescue ? 1 : Math.max(1, RESCUES + m.rescues)
  if (contract) run.contracts = offerContracts(run)
  dealTray(run, [])
  return run
}

/** The board takes moves (no question or bomb offer is waiting). */
export const idle = (run: RunState): boolean => run.status === 'playing' && !run.ask && !run.offer

function clearLines(run: RunState, lines: Lines, full: number[], events: DigEvent[]): Fuse[] {
  if (!full.length) return []
  const m = mods(run)
  const k = full.length
  const set = new Set(full.flatMap((r) => lines.runs[r]))
  const cells = [...set].map((i) => ({ i, ink: run.world.ink[i] }))
  /** What a run is worth: Kiến trúc sư doubles the long ones, Cầu vồng those of one colour. */
  const worth = (cellsOf: number[]) => {
    const one = cellsOf.length >= 3 && run.world.ink[cellsOf[0]] > 0 && cellsOf.every((i) => run.world.ink[i] === run.world.ink[cellsOf[0]])
    return cellsOf.length * (m.longLines && cellsOf.length >= 5 ? 2 : 1) * (m.rainbow && one ? 2 : 1)
  }
  const sum = full.reduce((n, r) => n + worth(lines.runs[r]), 0)
  for (const i of set) run.world.ink[i] = 0
  run.combo++
  run.dry = 0
  run.stats.lines += k
  const mult = (1 + 0.5 * (k - 1)) * (1 + 0.25 * Math.min(run.combo - 1, 4))
  const energy = Math.round(sum * mult)
  events.push({ e: 'cleared', runs: full.map((r) => lines.runs[r]), cells, energy, combo: run.combo, mult })
  const coins = pay(run, Math.round(k * COINS.line * mult), 'line', events)
  run.score += energy * 10 + coins
  gainEnergy(run, energy, events)
  if (full.some((r) => lines.runs[r].length >= 6)) progress(run, 'line', 1, events)
  const queue: Fuse[] = takeArmed(run, (at) => set.has(at)).map((bomb) => ({ bomb }))
  if (m.seep) seep(run, set, events, queue)
  return queue
}

/** Mạch ngầm: the rock beside a cleared line takes a layer of damage. */
function seep(run: RunState, cleared: ReadonlySet<number>, events: DigEvent[], queue: Fuse[]): void {
  const { w, kind } = run.world
  const beside = new Set<number>()
  for (const i of cleared) for (const n of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < kind.length && kind[n] !== FLOOR) beside.add(n)
  if (!beside.size) return
  const t = newTally()
  for (const i of beside) strike(run, i, 1, t)
  events.push({ e: 'worn', cells: t.cells, by: 'seep' })
  pay(run, t.coins, 'ore', events)
  for (const bomb of settleBreaks(run, t, events)) queue.push({ bomb })
  run.score += t.broken.length * 5 + t.peeled
}

/** Sets off a queue, then lets the mine react: sand may slide in, and complete lines of its own. */
function blow(run: RunState, queue: Fuse[], events: DigEvent[]): void {
  if (!queue.length) return
  const from = events.length
  detonate(run, queue, events)
  const hits = new Set<number>()
  for (const ev of events.slice(from)) if (ev.e === 'exploded') for (const c of ev.cells) hits.add(c.i)
  const slid = collapse(run, hits, events)
  if (slid >= 0) {
    const lines = lineMap(run.world)
    const more = clearLines(run, lines, fullRuns(occupancy(run.world, run.armed), lines, [slid]), events)
    if (more.length) detonate(run, more, events)
  }
  afterBlast(run, events)
}

/** After bombs: a rescue bomb must leave something to do, so deal again if nothing fits. */
function afterBlast(run: RunState, events: DigEvent[]): void {
  if (!run.rescued) return
  run.rescued = false
  if (!anyFits(run)) dealTray(run, events)
}

/** Put tray[slot] with the top-left of its box at (x, y). */
export function place(run: RunState, slot: number, x: number, y: number): DigEvent[] | null {
  const piece = run.tray[slot]
  if (!piece || !idle(run)) return null
  const cells = SHAPE_BY_ID.get(piece.id)!.cells
  const w = run.world.w
  if (!canPlace(occupancy(run.world, run.armed), w, cells, x, y)) return null
  const at = cellIndices(w, cells, x, y)
  // lava left before this turn goes off after it
  const molten = run.world.lava.length > 0
  for (const i of at) run.world.ink[i] = piece.ink
  run.tray[slot] = null
  run.stats.placed++
  const events: DigEvent[] = [{ e: 'placed', slot, cells: at, ink: piece.ink }]

  const lines = lineMap(run.world)
  const full = fullRuns(occupancy(run.world, run.armed), lines, at)
  if (!full.length) {
    run.combo = 0
    run.dry++
  }
  const queue = clearLines(run, lines, full, events)
  if (molten) queue.push(...erupt(run, events))

  for (const bomb of [...run.armed]) {
    if (bomb.timer === undefined) continue
    bomb.timer--
    events.push({ e: 'tick', at: bomb.at, left: bomb.timer })
    if (bomb.timer <= 0) {
      run.armed.splice(run.armed.indexOf(bomb), 1)
      queue.push({ bomb, timed: true })
    }
  }
  blow(run, queue, events)
  regrow(run, events)
  if (run.tray.every((p) => !p)) dealTray(run, events)
  settle(run, events)
  return events
}

export const canArm = (run: RunState, at: number): boolean =>
  idle(run) && run.world.kind[at] === FLOOR && !run.armed.some((b) => b.at === at)

/**
 * Drop inventory bomb `index` on pit cell `at` (a filled cell is fine). It counts as filled for lines,
 * so dropping it into the last gap of a line sets it off.
 */
export function arm(run: RunState, index: number, at: number, dir: Dir = 0): DigEvent[] | null {
  const type = run.inv[index]
  if (!type || !canArm(run, at)) return null
  run.inv.splice(index, 1)
  const timer = type === 'hengio' ? Math.max(1, TIMER - mods(run).timerCut) : undefined
  run.armed.push(timer === undefined ? { type, at, dir } : { type, at, dir, timer })
  const events: DigEvent[] = [{ e: 'armed', type, at, dir, timer }]
  const lines = lineMap(run.world)
  const full = fullRuns(occupancy(run.world, run.armed), lines, [at])
  if (full.length) blow(run, clearLines(run, lines, full, events), events)
  settle(run, events)
  return events
}

/** "Kích nổ": every armed bomb, in the order they were dropped. */
export function explode(run: RunState): DigEvent[] | null {
  if (!idle(run) || !run.armed.length) return null
  const events: DigEvent[] = []
  const queue = run.armed.map((bomb) => ({ bomb }))
  run.armed = []
  blow(run, queue, events)
  settle(run, events)
  return events
}

/** The exact cells a bomb would hit from here (Nhân bản shows what it would repeat). */
export function previewBomb(run: RunState, index: number, at: number, dir: Dir = 0): Plan | null {
  const type = run.inv[index]
  if (!type || run.world.kind[at] !== FLOOR) return null
  return planFor(run, type, at, dir)
}

/** For the drag ghost: the cells covered and the runs this would clear; null when it does not fit. */
export function previewPlace(run: RunState, slot: number, x: number, y: number): { cells: number[]; runs: number[][] } | null {
  const piece = run.tray[slot]
  if (!piece) return null
  const shape = SHAPE_BY_ID.get(piece.id)!.cells
  const occ = occupancy(run.world, run.armed)
  if (!canPlace(occ, run.world.w, shape, x, y)) return null
  const cells = cellIndices(run.world.w, shape, x, y)
  for (const i of cells) occ[i] = 1
  const lines = lineMap(run.world)
  return { cells, runs: fullRuns(occ, lines, cells).map((r) => lines.runs[r]) }
}

/** Aimed bombs need a drag direction. */
export const aimed = (run: RunState, type: keyof typeof BOMBS): boolean =>
  !!BOMBS[type === 'nhanban' && run.lastBomb ? run.lastBomb.id : type].aimed
