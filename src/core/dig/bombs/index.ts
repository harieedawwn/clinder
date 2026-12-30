// The bomb registry (spec §6): all 24 types, and the one function that says what a bomb would hit.
import { BASIC } from './basic'
import { CLEVER } from './clever'
import { HEAVY } from './heavy'
import { offset, plus, xy } from './geometry'
import { STEP, type BombDef, type BombId, type Dir, type Lv, type Plan, type PlanCtx } from './types'
import { ICE, MUSH, type World } from '../terrain'

export * from './types'

const CLONE: BombDef = {
  id: 'nhanban', name: 'Nhân bản', tier: 4,
  // alone it behaves as a Bom tròn; planBomb() swaps in the bomb being repeated
  plan: (w, at, dir, lv, ctx) => BOMBS.tron.plan(w, at, dir, lv, ctx),
}

export const BOMB_LIST: readonly BombDef[] = [...BASIC, ...CLEVER, ...HEAVY, CLONE]
export const BOMBS = Object.fromEntries(BOMB_LIST.map((b) => [b.id, b])) as Record<BombId, BombDef>

export interface Clone {
  id: BombId
  lv: Lv
}

/** Ice shatters outward: every damaged ice cell also hits its four neighbours (one step, no cascade). */
function spreadIce(world: World, plan: Plan): void {
  const ice = [...plan.hits].filter(([i, d]) => d > 0 && world.kind[i] === ICE)
  for (const [i] of ice) {
    for (const [dx, dy] of STEP) {
      const n = offset(world, i, dx, dy)
      if (n !== null && !plan.hits.get(n)) plan.hits.set(n, 1)
    }
  }
}

/** Mushrooms caught in a blast throw a small one on, two cells further from the bomb (at most three of them). */
function bounceMush(world: World, plan: Plan, at: number, up: number): void {
  const [ax, ay] = xy(world, at)
  const near = (i: number) => Math.hypot(xy(world, i)[0] - ax, xy(world, i)[1] - ay)
  const caps = [...plan.hits].filter(([i, d]) => d > 0 && world.kind[i] === MUSH && i !== at).map(([i]) => i)
  caps.sort((a, b) => near(a) - near(b) || a - b)
  for (const m of caps.slice(0, 3)) {
    const [mx, my] = xy(world, m)
    const to = offset(world, m, 2 * Math.sign(mx - ax), 2 * Math.sign(my - ay))
    if (to === null) continue
    plus(world, plan, to, 1, 1 + up)
    ;(plan.bounces ??= []).push([m, to])
  }
}

/**
 * Everything a bomb hits, ice spread included. Preview and detonation both call this, so they always agree.
 * `copy` is the last bomb used (for Nhân bản): its shape is repeated, stronger by the clone's own level.
 */
export function planBomb(world: World, id: BombId, at: number, dir: Dir, lv: Lv, copy: Clone | null, ctx: PlanCtx = {}): Plan {
  let plan: Plan
  if (id === 'nhanban' && copy && copy.id !== 'nhanban') {
    plan = BOMBS[copy.id].plan(world, at, dir, copy.lv, ctx)
    for (const [i, d] of plan.hits) if (d > 0) plan.hits.set(i, d + lv)
  } else plan = BOMBS[id].plan(world, at, dir, lv, ctx)
  bounceMush(world, plan, at, ctx.bounceUp ?? 0)
  spreadIce(world, plan)
  // whatever the shape, the bomb takes the block it sits on with it
  if (!plan.hits.has(at)) plan.hits.set(at, 0)
  return plan
}
