// Tier 1 and 2: the everyday bombs. Numbers are starting values for playtest tuning.
import { area, disc, hit, newPlan, offset, pitRun, plus, ray, square, xy } from './geometry'
import { STEP, type BombDef, type Plan } from './types'
import { FLOOR, type World } from '../terrain'

/** Both diagonals through `at`. */
function diagonals(world: World, plan: Plan, at: number, r: number, dmg: number) {
  area(world, plan, at, r, dmg, (dx, dy) => Math.abs(dx) === Math.abs(dy))
}

export const BASIC: BombDef[] = [
  {
    id: 'phao', name: 'Pháo nhỏ', tier: 1,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      plus(w, p, at, [1, 1, 2][lv], [1, 2, 2][lv])
      return p
    },
  },
  {
    id: 'tron', name: 'Bom tròn', tier: 1,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      if (lv < 2) square(w, p, at, 1, [1, 2][lv])
      else disc(w, p, at, 2, 2)
      return p
    },
  },
  {
    id: 'day', name: 'Thuốc nổ dây', tier: 1,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      for (const dy of lv < 2 ? [0] : [-1, 0, 1]) {
        const from = offset(w, at, 0, dy)
        // a side row only where the pit reaches, so it never digs a row of its own far away
        if (from !== null && (dy === 0 || w.kind[from] === FLOOR)) pitRun(w, p, from, true, [1, 2, 3][lv], [1, 1, 2][lv])
      }
      return p
    },
  },
  {
    id: 'cot', name: 'Mìn cột', tier: 1,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      for (const dx of lv < 2 ? [0] : [-1, 0, 1]) {
        const from = offset(w, at, dx, 0)
        if (from !== null && (dx === 0 || w.kind[from] === FLOOR)) pitRun(w, p, from, false, [1, 2, 3][lv], [1, 1, 2][lv])
      }
      return p
    },
  },
  {
    id: 'chuthap', name: 'Chữ thập', tier: 2,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      const ext = [2, 3, 4][lv]
      const dmg = [1, 2, 3][lv]
      pitRun(w, p, at, true, ext, dmg)
      pitRun(w, p, at, false, ext, dmg)
      return p
    },
  },
  {
    id: 'cheo', name: 'Bom chéo', tier: 2,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      diagonals(w, p, at, [3, 4, 5][lv], [2, 2, 3][lv])
      return p
    },
  },
  {
    id: 'khoan', name: 'Bom khoan', tier: 2, aimed: true,
    plan: (w, at, dir, lv) => {
      const p = newPlan(at)
      const depth = [4, 5, 6][lv]
      const dmg = [5, 5, 8][lv]
      const [sx, sy] = STEP[dir]
      // the drill body: across the pit for free, then `depth` cells of rock
      const path = [at, ...ray(w, at, dir)]
      let drilled = 0
      for (const i of path) {
        if (w.kind[i] !== FLOOR || drilled) drilled++
        if (drilled > depth) break
        const [x, y] = xy(w, i)
        const d = drilled ? dmg : 0
        hit(w, p, x, y, d)
        if (lv === 2) {
          hit(w, p, x + sy, y + sx, d)
          hit(w, p, x - sy, y - sx, d)
        }
        if (drilled) p.centres.push(i)
      }
      // no rock that way: it just goes off where it is
      if (!drilled) plus(w, p, at, 1, dmg)
      return p
    },
  },
  {
    id: 'chum', name: 'Bom chùm', tier: 2,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      const dmg = [1, 2, 2][lv]
      const spread: [number, number][] = [[-2, -2], [2, -2], [-2, 2], [2, 2]]
      if (lv === 2) spread.push([0, -3], [0, 3], [-3, 0], [3, 0])
      plus(w, p, at, 1, dmg)
      for (const [dx, dy] of spread) {
        const c = offset(w, at, dx, dy)
        if (c === null) continue
        plus(w, p, c, 1, dmg)
        p.centres.push(c)
      }
      return p
    },
  },
  {
    id: 'hengio', name: 'Bom hẹn giờ', tier: 2,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      if (lv === 0) square(w, p, at, 1, 1)
      else disc(w, p, at, 2, [1, 1, 2][lv])
      return p
    },
  },
]
