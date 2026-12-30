// The bomb registry (spec §6): all 24 types, and the one function that says what a bomb would hit.
import { BASIC } from './basic'
import { CLEVER } from './clever'
import { HEAVY } from './heavy'
import { offset } from './geometry'
import { STEP, type BombDef, type BombId, type Dir, type Lv, type Plan } from './types'
import { ICE, type World } from '../terrain'

export * from './types'

const CLONE: BombDef = {
  id: 'nhanban', name: 'Nhân bản', tier: 4,
  // alone it behaves as a Bom tròn; planBomb() swaps in the bomb being repeated
  plan: (w, at, dir, lv) => BOMBS.tron.plan(w, at, dir, lv),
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

/**
 * Everything a bomb hits, ice spread included. Preview and detonation both call this, so they always agree.
 * `copy` is the last bomb used (for Nhân bản): its shape is repeated, stronger by the clone's own level.
 */
export function planBomb(world: World, id: BombId, at: number, dir: Dir, lv: Lv, copy: Clone | null): Plan {
  let plan: Plan
  if (id === 'nhanban' && copy && copy.id !== 'nhanban') {
    plan = BOMBS[copy.id].plan(world, at, dir, copy.lv)
    for (const [i, d] of plan.hits) if (d > 0) plan.hits.set(i, d + lv)
  } else plan = BOMBS[id].plan(world, at, dir, lv)
  spreadIce(world, plan)
  // whatever the shape, the bomb takes the block it sits on with it
  if (!plan.hits.has(at)) plan.hits.set(at, 0)
  return plan
}
