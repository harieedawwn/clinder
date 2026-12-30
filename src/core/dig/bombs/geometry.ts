// Blast geometry: every helper adds cells to a plan and silently drops what falls outside the world.
import { FLOOR, type World } from '../terrain'
import { STEP, type Dir, type Plan } from './types'

export const newPlan = (at: number): Plan => ({ hits: new Map(), centres: [at] })

export const xy = (world: World, i: number): [number, number] => [i % world.w, Math.floor(i / world.w)]

export const inside = (world: World, x: number, y: number): boolean => x >= 0 && y >= 0 && x < world.w && y < world.h

/** Overlapping parts of a blast keep the strongest damage. */
export function hit(world: World, plan: Plan, x: number, y: number, dmg: number): void {
  if (!inside(world, x, y)) return
  const i = y * world.w + x
  plan.hits.set(i, Math.max(dmg, plan.hits.get(i) ?? 0))
}

/** Every cell within `r` of `at` for which `keep(dx, dy)` holds. */
export function area(world: World, plan: Plan, at: number, r: number, dmg: number, keep: (dx: number, dy: number) => boolean = () => true): void {
  const [cx, cy] = xy(world, at)
  const n = Math.floor(r)
  for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (keep(dx, dy)) hit(world, plan, cx + dx, cy + dy, dmg)
}

export const square = (world: World, plan: Plan, at: number, r: number, dmg: number) => area(world, plan, at, r, dmg)
export const diamond = (world: World, plan: Plan, at: number, r: number, dmg: number) =>
  area(world, plan, at, r, dmg, (dx, dy) => Math.abs(dx) + Math.abs(dy) <= r)
/** Rounded disc: cells whose centre is within r + ½. */
export const disc = (world: World, plan: Plan, at: number, r: number, dmg: number) =>
  area(world, plan, at, r, dmg, (dx, dy) => Math.hypot(dx, dy) <= r + 0.5)
export const plus = (world: World, plan: Plan, at: number, r: number, dmg: number) =>
  area(world, plan, at, r, dmg, (dx, dy) => (dx === 0 || dy === 0))

/** The contiguous floor run through `at` along one axis, plus `ext` cells beyond each end. */
export function pitRun(world: World, plan: Plan, at: number, horizontal: boolean, ext: number, dmg: number): void {
  const [cx, cy] = xy(world, at)
  const [sx, sy] = horizontal ? [1, 0] : [0, 1]
  hit(world, plan, cx, cy, dmg)
  for (const sign of [1, -1]) {
    let beyond = 0
    for (let k = 1; beyond < ext; k++) {
      const x = cx + sx * k * sign
      const y = cy + sy * k * sign
      if (!inside(world, x, y)) break
      // once past the end of the pit, count the extension even if more floor follows
      if (beyond || world.kind[y * world.w + x] !== FLOOR) beyond++
      hit(world, plan, x, y, dmg)
    }
  }
}

/** Cell indices from the neighbour of `at` to the edge of the world. */
export function ray(world: World, at: number, dir: Dir): number[] {
  let [x, y] = xy(world, at)
  const [sx, sy] = STEP[dir]
  const out: number[] = []
  while (inside(world, (x += sx), (y += sy))) out.push(y * world.w + x)
  return out
}

/** `n` steps from `at` in `dir`, or null when that leaves the world. */
export function offset(world: World, at: number, dx: number, dy: number): number | null {
  const [x, y] = xy(world, at)
  return inside(world, x + dx, y + dy) ? (y + dy) * world.w + x + dx : null
}
