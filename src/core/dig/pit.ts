// The board: the irregular set of floor cells. Lines, placement tests and line clears live here.
// A line is a maximal horizontal or vertical run of floor cells (length ≥ 2) that is completely filled.
import type { Offset } from './pieces'
import { FLOOR, type World } from './terrain'

export interface Lines {
  /** Every run of floor cells of length ≥ 2, as cell indices. */
  runs: number[][]
  /** Cell index → indices into `runs`. */
  through: number[][]
}

/** Runs depend on the floor shape only, so callers may reuse the result while no terrain breaks. */
export function lineMap(world: World): Lines {
  const { w, h, kind } = world
  const runs: number[][] = []
  const through: number[][] = Array.from({ length: w * h }, () => [])
  const scan = (start: number, step: number, count: number) => {
    let run: number[] = []
    for (let k = 0; k <= count; k++) {
      const i = start + k * step
      if (k < count && kind[i] === FLOOR) run.push(i)
      else {
        if (run.length >= 2) {
          for (const c of run) through[c].push(runs.length)
          runs.push(run)
        }
        run = []
      }
    }
  }
  for (let y = 0; y < h; y++) scan(y * w, 1, w)
  for (let x = 0; x < w; x++) scan(x, w, h)
  return { runs, through }
}

/** 1 where a piece cannot go: terrain, a placed block or an armed bomb. */
export function occupancy(world: World, bombs: readonly { at: number }[] = []): Uint8Array {
  const occ = new Uint8Array(world.w * world.h)
  for (let i = 0; i < occ.length; i++) occ[i] = world.kind[i] !== FLOOR || world.ink[i] ? 1 : 0
  for (const b of bombs) occ[b.at] = 1
  return occ
}

export function canPlace(occ: Uint8Array, w: number, cells: readonly Offset[], x: number, y: number): boolean {
  const h = occ.length / w
  for (const [cx, cy] of cells) {
    const px = x + cx
    const py = y + cy
    if (px < 0 || py < 0 || px >= w || py >= h || occ[py * w + px]) return false
  }
  return true
}

/** Every top-left index where the shape fits. */
export function positions(occ: Uint8Array, w: number, cells: readonly Offset[]): number[] {
  const out: number[] = []
  for (let i = 0; i < occ.length; i++) if (canPlace(occ, w, cells, i % w, Math.floor(i / w))) out.push(i)
  return out
}

export function fitsAnywhere(occ: Uint8Array, w: number, cells: readonly Offset[]): boolean {
  for (let i = 0; i < occ.length; i++) if (canPlace(occ, w, cells, i % w, Math.floor(i / w))) return true
  return false
}

export const cellIndices = (w: number, cells: readonly Offset[], x: number, y: number): number[] =>
  cells.map(([cx, cy]) => (y + cy) * w + x + cx)

/** Indices of the runs through `touched` that are now completely filled. */
export function fullRuns(occ: Uint8Array, lines: Lines, touched: readonly number[]): number[] {
  const out: number[] = []
  for (const i of touched) {
    for (const r of lines.through[i]) if (!out.includes(r) && lines.runs[r].every((c) => occ[c])) out.push(r)
  }
  return out
}

/** Places on a copy of the occupancy and empties the completed runs (dealer and bots look ahead with this). */
export function simulate(occ: Uint8Array, lines: Lines, at: readonly number[]): { occ: Uint8Array; cleared: number[] } {
  const next = occ.slice()
  for (const i of at) next[i] = 1
  const cleared = fullRuns(next, lines, at)
  for (const r of cleared) for (const i of lines.runs[r]) next[i] = 0
  return { occ: next, cleared }
}
