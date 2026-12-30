// Terrain kinds and the seeded world: harder rings around the pit, broken up by noise (spec §1).
import { PIT0, WORLD } from './config'
import { int, makeRng, next, type Rng } from './rng'

export const FLOOR = 0
export const DIRT = 1
export const GRAVEL = 2
export const STONE = 3
export const ORE = 4
export const ICE = 5
export const METAL = 6
export const CORE = 7

/** Layers of each kind, indexed by kind. */
export const LAYERS = [0, 1, 2, 3, 3, 2, 5, 8] as const
export const TERRAIN_NAMES = ['nền', 'đất', 'sỏi', 'đá', 'quặng', 'băng', 'kim loại', 'lõi pha lê'] as const

/** Cells are row-major; `kind` 0 is pit floor, `ink` 0 is an empty floor cell. */
export interface World {
  w: number
  h: number
  kind: number[]
  hp: number[]
  ink: number[]
}

export function emptyWorld(kind: number = DIRT, w: number = WORLD, h: number = WORLD): World {
  const n = w * h
  return { w, h, kind: new Array(n).fill(kind), hp: new Array(n).fill(LAYERS[kind]), ink: new Array(n).fill(0) }
}

export function setCell(world: World, i: number, kind: number): void {
  world.kind[i] = kind
  world.hp[i] = LAYERS[kind]
}

export const area = (world: World): number => world.kind.reduce((n, k) => n + (k === FLOOR ? 1 : 0), 0)

/** Smooth value noise in [-1, 1] on a lattice of `step` cells. */
function noise(rng: Rng, w: number, h: number, step: number): (x: number, y: number) => number {
  const cols = Math.ceil(w / step) + 2
  const lattice = Array.from({ length: cols * (Math.ceil(h / step) + 2) }, () => next(rng) * 2 - 1)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const gx = x / step
    const gy = y / step
    const ix = Math.floor(gx)
    const iy = Math.floor(gy)
    const fx = smooth(gx - ix)
    const fy = smooth(gy - iy)
    const at = (a: number, b: number) => lattice[b * cols + a]
    const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx
    const bot = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx
    return top * (1 - fy) + bot * fy
  }
}

export function genWorld(seed: number): World {
  // its own stream, so the world depends on the seed only
  const rng = makeRng(seed ^ 0x5eed)
  const world = emptyWorld()
  const { w, h } = world
  const warp = noise(rng, w, h, 3)
  const vein = noise(rng, w, h, 2)
  const frost = noise(rng, w, h, 4)
  const mid = (WORLD - 1) / 2
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - mid)
      const dy = Math.abs(y - mid)
      // between square and round rings
      const d = (Math.max(dx, dy) + Math.hypot(dx, dy)) / 2
      const r = d + warp(x, y) * 1.4
      let kind: number = r < 3.6 ? DIRT : r < 5.6 ? GRAVEL : r < 8.2 ? STONE : r < 11.6 ? METAL : CORE
      if (r >= 5.6 && r < 10.5 && frost(x, y) > 0.3) kind = ICE
      if (d >= 2.5 && d < 12 && vein(x, y) > 0.5) kind = ORE
      // the first ring is always soft, so the first bomb visibly opens the pit
      if (Math.max(dx, dy) <= 2) kind = DIRT
      setCell(world, y * w + x, kind)
    }
  }
  // a few coins within early reach whatever the noise did
  let near = 0
  while (near < 3) {
    const x = Math.floor(mid) - 3 + int(rng, 8)
    const y = Math.floor(mid) - 3 + int(rng, 8)
    if (Math.max(Math.abs(x - mid), Math.abs(y - mid)) <= 2) continue
    setCell(world, y * w + x, ORE)
    near++
  }
  const from = Math.floor((WORLD - PIT0) / 2)
  for (let y = from; y < from + PIT0; y++) for (let x = from; x < from + PIT0; x++) setCell(world, y * w + x, FLOOR)
  return world
}
