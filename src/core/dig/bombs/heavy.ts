// Tier 4 and 5: the big ones. Nhân bản has no shape of its own (see index.ts).
import { area, disc, newPlan, offset, plus, ray, square, xy } from './geometry'
import { STEP, type BombDef } from './types'
import { FLOOR, type World } from '../terrain'

/** Terrain cells that touch the pit (diagonals too when `wide`). */
function rim(world: World, wide: boolean): number[] {
  const around: [number, number][] = wide ? [...STEP, [-1, -1], [1, -1], [-1, 1], [1, 1]] : [...STEP]
  const out: number[] = []
  for (let i = 0; i < world.kind.length; i++) {
    if (world.kind[i] === FLOOR) continue
    const touches = around.some(([dx, dy]) => {
      const n = offset(world, i, dx, dy)
      return n !== null && world.kind[n] === FLOOR
    })
    if (touches) out.push(i)
  }
  return out
}

/** `n` rim cells spread evenly round the pit, starting toward `at`. Deterministic, so the preview is exact. */
function strikes(world: World, at: number, n: number): number[] {
  const cells = rim(world, false)
  if (cells.length <= n) return cells
  let sx = 0
  let sy = 0
  let count = 0
  for (let i = 0; i < world.kind.length; i++) {
    if (world.kind[i] !== FLOOR) continue
    const [x, y] = xy(world, i)
    sx += x
    sy += y
    count++
  }
  const angle = (i: number) => {
    const [x, y] = xy(world, i)
    return Math.atan2(y - sy / count, x - sx / count)
  }
  const start = angle(at)
  const turn = (i: number) => (angle(i) - start + 4 * Math.PI) % (2 * Math.PI)
  cells.sort((a, b) => turn(a) - turn(b) || a - b)
  return Array.from({ length: n }, (_, k) => cells[Math.floor((k * cells.length) / n)])
}

export const HEAVY: BombDef[] = [
  {
    id: 'tenlua', name: 'Tên lửa', tier: 4, aimed: true,
    plan: (w, at, dir, lv, ctx) => {
      const p = newPlan(at)
      const path = ray(w, at, dir)
      const end = ctx.target ?? path.filter((i) => w.kind[i] !== FLOOR).at(-1) ?? path.at(-1) ?? at
      // stop short of the edge so the whole blast lands inside the world
      const r = lv < 2 ? 2 : 3
      const [ex, ey] = xy(w, end)
      const far = Math.min(w.h - 1 - r, Math.max(r, ey)) * w.w + Math.min(w.w - 1 - r, Math.max(r, ex))
      if (lv < 2) square(w, p, far, 2, [3, 4][lv])
      else disc(w, p, far, 3, 5)
      p.centres.push(far)
      return p
    },
  },
  {
    id: 'hoden', name: 'Hố đen', tier: 4,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      // the pull: blocks and bombs around it are swallowed, rock only inside the core
      square(w, p, at, [4, 4, 5][lv], 0)
      square(w, p, at, [2, 2, 3][lv], [5, 8, 8][lv])
      return p
    },
  },
  {
    id: 'phale', name: 'Pha lê', tier: 4,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      square(w, p, at, 2, [2, 3, 3][lv])
      p.crystal = [1, 1, 2][lv]
      return p
    },
  },
  {
    id: 'muabom', name: 'Mưa bom', tier: 4,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      for (const c of strikes(w, at, [8, 10, 12][lv])) {
        if (lv === 2) square(w, p, c, 1, 2)
        else plus(w, p, c, 1, 2)
        p.centres.push(c)
      }
      return p
    },
  },
  {
    id: 'tia', name: 'Tia', tier: 4, aimed: true,
    plan: (w, at, dir, lv) => {
      const p = newPlan(at)
      const half = lv === 2 ? 2 : 1
      const dmg = [2, 3, 3][lv]
      const vertical = dir % 2 === 0
      area(w, p, at, Math.max(w.w, w.h), dmg, (dx, dy) => Math.abs(vertical ? dx : dy) <= half)
      return p
    },
  },
  {
    id: 'diachan', name: 'Địa chấn', tier: 4,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      p.hits.set(at, 0)
      for (const i of rim(w, lv === 2)) p.hits.set(i, [1, 2, 2][lv])
      return p
    },
  },
  {
    id: 'hatnhan', name: 'Hạt nhân', tier: 5,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      disc(w, p, at, [5, 6, 7][lv], [5, 5, 8][lv])
      return p
    },
  },
  {
    id: 'phanvatchat', name: 'Phản vật chất', tier: 5,
    plan: (w, at, _d, lv) => {
      const p = newPlan(at)
      if (lv === 2) square(w, p, at, 5, 5)
      square(w, p, at, [3, 4, 4][lv], 99)
      return p
    },
  },
]
