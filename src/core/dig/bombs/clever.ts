// Tier 3: bombs with a trick.
import { area, diamond, hit, inside, newPlan, offset, plus, ray, square, xy } from './geometry'
import { STEP, type BombDef, type Plan } from './types'
import { FLOOR, DIRT, GRAVEL, ICE, MUSH, ORE, SAND, type World } from '../terrain'

/** Ore touched by the blast goes off too, and takes connected ore with it (at most `limit` veins). */
function igniteOre(world: World, plan: Plan, limit: number) {
  const queue = [...plan.hits.keys()].filter((i) => world.kind[i] === ORE)
  const lit = new Set<number>()
  for (let k = 0; k < queue.length && lit.size < limit; k++) {
    const i = queue[k]
    if (lit.has(i)) continue
    lit.add(i)
    plan.centres.push(i)
    square(world, plan, i, 1, 2)
    hit(world, plan, ...xy(world, i), 3)
    for (const [dx, dy] of STEP) {
      const n = offset(world, i, dx, dy)
      if (n !== null && world.kind[n] === ORE) queue.push(n)
    }
  }
}

/** Rock the rolling bomb cannot plough through. */
const soft = (kind: number) => kind === FLOOR || kind === DIRT || kind === GRAVEL || kind === ICE || kind === SAND || kind === MUSH

export const CLEVER: BombDef[] = [
  {
    id: 'daychuyen', name: 'Dây chuyền', tier: 3,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      square(w, p, at, 1, [1, 2, 2][lv])
      p.reach = [3, 4, 5][lv]
      igniteOre(w, p, [6, 10, 16][lv])
      return p
    },
  },
  {
    id: 'tu', name: 'Bom từ', tier: 3,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      square(w, p, at, 1, [1, 1, 2][lv])
      p.oreMult = 2
      const r = [3, 4, 5][lv]
      const [cx, cy] = xy(w, at)
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (!inside(w, x, y) || w.kind[y * w.w + x] !== ORE) continue
          p.hits.set(y * w.w + x, 3)
          p.centres.push(y * w.w + x)
        }
      }
      return p
    },
  },
  {
    id: 'nhiet', name: 'Bom nhiệt', tier: 3,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      diamond(w, p, at, [2, 3, 3][lv], [1, 1, 2][lv])
      p.hot = true
      return p
    },
  },
  {
    id: 'song', name: 'Bom sóng', tier: 3,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      const outer = [3, 3, 4][lv]
      area(w, p, at, outer, [2, 3, 3][lv], (dx, dy) => {
        const d = Math.hypot(dx, dy)
        return d > 1.5 && d <= outer + 0.5
      })
      return p
    },
  },
  {
    id: 'lan', name: 'Bom lăn', tier: 3, aimed: true,
    plan: (w, at, dir, lv, ctx) => {
      const p = newPlan(at)
      const [sx, sy] = STEP[dir]
      let end = at
      const path = [at]
      const line = ray(w, at, dir)
      for (const i of line) {
        if (!soft(w.kind[i])) break
        end = i
        path.push(i)
      }
      // on ice it skids on, as far again, whatever is in the way
      if (ctx.far) {
        for (const i of line.slice(path.length - 1, 2 * (path.length - 1) + 2)) {
          end = i
          path.push(i)
        }
      }
      for (const i of path) {
        const [x, y] = xy(w, i)
        for (const k of lv === 2 ? [-1, 0, 1] : [0]) hit(w, p, x + k * sy, y + k * sx, 1)
      }
      // the final burst reaches into the hard rock that stopped it
      square(w, p, end, [1, 2, 2][lv], [2, 2, 3][lv])
      p.centres.push(end)
      return p
    },
  },
  {
    id: 'nay', name: 'Bom nảy', tier: 3, aimed: true,
    plan: (w, at, dir, lv, ctx) => {
      const p = newPlan(at)
      const [sx, sy] = STEP[dir]
      const dmg = [1, 2, 2][lv] + (ctx.bounceUp ?? 0)
      for (let k = 1; k <= [3, 4, 4][lv] * (ctx.far ? 2 : 1); k++) {
        const c = offset(w, at, sx * 2 * k, sy * 2 * k)
        if (c === null) break
        if (lv === 2) square(w, p, c, 1, dmg)
        else plus(w, p, c, 1, dmg)
        p.centres.push(c)
      }
      // thrown straight into the edge: it just goes off where it is
      if (p.centres.length === 1) plus(w, p, at, 1, dmg)
      return p
    },
  },
]
