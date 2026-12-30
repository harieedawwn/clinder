// One run: create it, place pieces, arm and set off bombs. Actions mutate the plain state and return the
// events the renderer animates, or null when the move is not allowed (state untouched).
import { BOMBS, planBomb, type Dir, type Plan } from './bombs'
import { detonate, levelOf, takeArmed, type Fuse } from './blast'
import { COINS, MIN_ITEMS, SLOTS0, TIMER } from './config'
import { gainEnergy } from './energy'
import { anyFits, dealTray, settle } from './flow'
import { newLearn, type Order } from './learn'
import { SHAPE_BY_ID } from './pieces'
import { canPlace, cellIndices, fullRuns, lineMap, occupancy, type Lines } from './pit'
import { makeRng } from './rng'
import { FLOOR, genWorld } from './terrain'
import type { DigEvent, RunState } from './types'

/** `ids` = poolIds(set). Null when the set is too small to play. */
export function newRun(ids: readonly string[], seed: number, order: Order = 'smart'): RunState | null {
  if (ids.length < MIN_ITEMS) return null
  const run: RunState = {
    v: 1, seed: seed | 0, rng: makeRng(seed), world: genWorld(seed), armed: [], inv: [], slots: SLOTS0, levels: {},
    tray: [], bags: {}, recent: [], energy: 0, charges: 0, boost: 0, coins: 0, rerolls: 0,
    combo: 0, streak: 0, dry: 0, learn: newLearn(ids, order), ask: null, offer: null, picks: 0,
    lastBomb: null, rescued: false, status: 'playing', won: false, score: 0, playMs: 0,
    stats: { placed: 0, lines: 0, bombs: 0, broken: 0, bestChain: 0, bestStreak: 0, questions: 0 },
  }
  dealTray(run, [])
  return run
}

/** The board takes moves (no question or bomb offer is waiting). */
export const idle = (run: RunState): boolean => run.status === 'playing' && !run.ask && !run.offer

function clearLines(run: RunState, lines: Lines, full: number[], events: DigEvent[]): Fuse[] {
  if (!full.length) return []
  const k = full.length
  const set = new Set(full.flatMap((r) => lines.runs[r]))
  const cells = [...set].map((i) => ({ i, ink: run.world.ink[i] }))
  for (const i of set) run.world.ink[i] = 0
  run.combo++
  run.dry = 0
  run.stats.lines += k
  const mult = (1 + 0.5 * (k - 1)) * (1 + 0.25 * Math.min(run.combo - 1, 4))
  const energy = Math.round(full.reduce((n, r) => n + lines.runs[r].length, 0) * mult)
  events.push({ e: 'cleared', runs: full.map((r) => lines.runs[r]), cells, energy, combo: run.combo, mult })
  const coins = Math.round(k * COINS.line * mult)
  run.coins += coins
  events.push({ e: 'coins', amount: coins, from: 'line' })
  run.score += energy * 10 + coins
  gainEnergy(run, energy, events)
  return takeArmed(run, (at) => set.has(at)).map((bomb) => ({ bomb }))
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

  for (const bomb of [...run.armed]) {
    if (bomb.timer === undefined) continue
    bomb.timer--
    events.push({ e: 'tick', at: bomb.at, left: bomb.timer })
    if (bomb.timer <= 0) {
      run.armed.splice(run.armed.indexOf(bomb), 1)
      queue.push({ bomb, timed: true })
    }
  }
  if (queue.length) {
    detonate(run, queue, events)
    afterBlast(run, events)
  }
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
  const timer = type === 'hengio' ? TIMER : undefined
  run.armed.push(timer === undefined ? { type, at, dir } : { type, at, dir, timer })
  const events: DigEvent[] = [{ e: 'armed', type, at, dir, timer }]
  const lines = lineMap(run.world)
  const full = fullRuns(occupancy(run.world, run.armed), lines, [at])
  if (full.length) {
    detonate(run, clearLines(run, lines, full, events), events)
    afterBlast(run, events)
  }
  settle(run, events)
  return events
}

/** "Kích nổ": every armed bomb, in the order they were dropped. */
export function explode(run: RunState): DigEvent[] | null {
  if (!idle(run) || !run.armed.length) return null
  const events: DigEvent[] = []
  const queue = run.armed.map((bomb) => ({ bomb }))
  run.armed = []
  detonate(run, queue, events)
  afterBlast(run, events)
  settle(run, events)
  return events
}

/** The exact cells a bomb would hit from here (Nhân bản shows what it would repeat). */
export function previewBomb(run: RunState, index: number, at: number, dir: Dir = 0): Plan | null {
  const type = run.inv[index]
  if (!type || run.world.kind[at] !== FLOOR) return null
  return planBomb(run.world, type, at, dir, levelOf(run, type), type === 'nhanban' ? run.lastBomb : null)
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
