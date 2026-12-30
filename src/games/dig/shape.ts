// The little map on a bomb card: which cells it takes, drawn around a small sample pit in plain dirt.
import { planBomb, type BombId, type Clone, type Lv } from '../../core/dig/bombs'
import { DIRT, emptyWorld, FLOOR, setCell } from '../../core/dig/terrain'

export interface ShapeMap {
  /** Cells per side of the square map. */
  n: number
  /** 0 untouched ground, 1 pit, 2 blasted; row by row. */
  cells: number[]
  /** Index of the bomb. */
  at: number
}

export function shapeMap(id: BombId, lv: Lv, last: Clone | null): ShapeMap {
  const world = emptyWorld(DIRT)
  const w = world.w
  const c = Math.floor(w / 2)
  for (let y = c - 1; y <= c + 1; y++) for (let x = c - 1; x <= c + 1; x++) setCell(world, y * w + x, FLOOR)
  const at = c * w + c
  const hits = [...planBomb(world, id, at, 1, lv, last).hits].filter(([i, d]) => d > 0 || i === at).map(([i]) => i)
  const far = Math.min(6, Math.max(3, ...hits.map((i) => Math.max(Math.abs((i % w) - c), Math.abs(Math.floor(i / w) - c)))))
  const n = far * 2 + 1
  const hit = new Set(hits)
  const cells = Array.from({ length: n * n }, (_, k) => {
    const i = (c - far + Math.floor(k / n)) * w + c - far + (k % n)
    return hit.has(i) ? 2 : world.kind[i] === FLOOR ? 1 : 0
  })
  return { n, cells, at: far * n + far }
}
