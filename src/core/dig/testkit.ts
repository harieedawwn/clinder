// Test helpers only: hand-built worlds and ASCII drawings of blasts.
import type { Plan } from './bombs'
import { lineMap } from './pit'
import { emptyWorld, FLOOR, setCell, STONE, type World } from './terrain'
import { newRun } from './run'
import { serialize } from './save'
import type { DigEvent, RunState } from './types'

export const IDS = Array.from({ length: 12 }, (_, i) => `q${i + 1}`)

export const at = (x: number, y: number, w = 24): number => y * w + x

/** `#` = pit floor, `x` = floor with a placed block; drawn with its top-left at (ox, oy). */
export function carve(world: World, ox: number, oy: number, rows: string[]): World {
  rows.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      if (ch !== '#' && ch !== 'x') return
      const i = at(ox + dx, oy + dy, world.w)
      setCell(world, i, FLOOR)
      if (ch === 'x') world.ink[i] = 1
    }),
  )
  return world
}

// tests draw on a 24×24 board: the rules work at any size, and the drawings stay small
export const rockWorld = (kind: number = STONE): World => emptyWorld(kind, 24, 24)

/** A fresh run whose world is replaced by solid `kind` with the pit drawn by `rows` at (ox, oy). */
export function testRun(rows: string[], kind: number = STONE, ox = 10, oy = 10, seed = 1): RunState {
  const run = newRun(IDS, seed)!
  run.world = carve(rockWorld(kind), ox, oy, rows)
  return run
}

export const only = <K extends DigEvent['e']>(events: DigEvent[] | null, e: K) =>
  (events ?? []).filter((ev): ev is Extract<DigEvent, { e: K }> => ev.e === e)

/** Cropped picture of a blast: digit = damage, `o` = pit cell it clears, `@` = the bomb, `_` = pit, `·` = rock. */
export function draw(world: World, plan: Plan, origin: number): string {
  const touched = [...plan.hits.keys()]
  for (let i = 0; i < world.kind.length; i++) if (world.kind[i] === FLOOR) touched.push(i)
  const xs = touched.map((i) => i % world.w)
  const ys = touched.map((i) => Math.floor(i / world.w))
  const rows: string[] = []
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    let row = ''
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
      const i = at(x, y, world.w)
      const d = plan.hits.get(i)
      if (i === origin) row += '@'
      else if (world.kind[i] === FLOOR) row += d === undefined ? '_' : 'o'
      else row += d === undefined || d === 0 ? '·' : String(Math.min(d, 9))
    }
    rows.push(row)
  }
  return rows.join('\n')
}

export const runsOf = (world: World): number[][] => lineMap(world).runs

export const PIT = ['####', '####', '####', '####']

/** Fill the tray with exactly these shapes. */
export const give = (run: RunState, ...ids: string[]) => {
  run.tray = [0, 1, 2].map((i) => (ids[i] ? { id: ids[i], ink: 2 } : null))
}

/**
 * A test run's state carried into a full-size world, as a save: the rules tests play on 24×24 boards, saves are
 * only ever WORLD-sized.
 */
export function savable(run: RunState): string {
  const full = newRun(IDS, 1)!.world
  return serialize({ ...run, world: full, armed: [], contract: run.contract && { ...run.contract, at: 0 } })
}
