// The seeded map: harder rings around the pit broken up by noise (spec §1), the mine's terrain mix, and everything
// buried in it (spec §8). Terrain and finds use separate streams, so the same seed always gives the same map.
import { BIOMES, type BiomeId } from './biomes'
import { PIT0, WORLD } from './config'
import { int, makeRng, next, shuffleInPlace, type Rng } from './rng'
import { CHEST, DIRT, emptyWorld, FLOOR, FOSSIL, HOLLOW, MUSH, NOTHING, ORE, setCell, SPRING, VAULT, VEIN, WALL, type World } from './terrain'

export interface GenOpts {
  biome: BiomeId
  /** × on the number of chests. */
  chests: number
  /** Cells the hard rings move inward (Độ sâu). */
  hard: number
  /** Fewer ore veins (Độ sâu). */
  poor: boolean
}

export const PLAIN: GenOpts = { biome: 'doico', chests: 1, hard: 0, poor: false }

/** Buried things per map, before multipliers. */
export const BURIED = { chest: 12, hollow: 9, spring: 6, fossil: 8, vein: 8, vault: 5 }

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

const MID = (WORLD - 1) / 2
const cheb = (i: number) => Math.max(Math.abs((i % WORLD) - MID), Math.abs(Math.floor(i / WORLD) - MID))
const apart = (a: number, b: number) => Math.max(Math.abs((a % WORLD) - (b % WORLD)), Math.abs(Math.floor(a / WORLD) - Math.floor(b / WORLD)))

/** Picks up to `n` cells in a distance band, at least `gap` apart from everything already taken. */
function scatter(world: World, rng: Rng, n: number, from: number, to: number, taken: number[], ok: (i: number) => boolean = () => true, gap = 3): number[] {
  const cells: number[] = []
  for (let i = 0; i < world.kind.length; i++) if (world.kind[i] !== FLOOR && cheb(i) >= from && cheb(i) <= to && ok(i)) cells.push(i)
  shuffleInPlace(rng, cells)
  const out: number[] = []
  for (const i of cells) {
    if (out.length >= n) break
    if (taken.some((t) => apart(t, i) < gap)) continue
    out.push(i)
    taken.push(i)
  }
  return out
}

/** Mỏ cổ: a chest inside a ring of ancient wall, and a few broken wall lines. */
function ruins(world: World, rng: Rng, taken: number[]): void {
  for (const c of scatter(world, rng, BURIED.vault, 5, 11, taken, () => true, 5)) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) setCell(world, c + dy * WORLD + dx, WALL)
    world.find[c] = VAULT
  }
  for (const start of scatter(world, rng, 7, 4, 13, taken, () => true, 4)) {
    const step = next(rng) < 0.5 ? 1 : WORLD
    for (let k = 0; k < 4; k++) {
      const i = start + k * step
      if (cheb(i) <= 16 && world.find[i] === NOTHING && world.kind[i] !== FLOOR) setCell(world, i, WALL)
    }
  }
}

function bury(world: World, seed: number, opts: GenOpts): void {
  const rng = makeRng(seed ^ 0xf1d5)
  const taken: number[] = []
  if (opts.biome === 'co') ruins(world, rng, taken)
  const put = (cells: number[], find: number) => cells.forEach((i) => (world.find[i] = find))
  const soft = (i: number) => world.kind[i] !== WALL && world.kind[i] !== MUSH
  const chests = Math.round(BURIED.chest * opts.chests)
  // one chest within early reach, so the first relic comes soon
  put(scatter(world, rng, 1, 3, 4, taken, soft), CHEST)
  put(scatter(world, rng, chests - 1, 5, 14, taken, soft), CHEST)
  put(scatter(world, rng, BURIED.hollow, 4, 14, taken, soft), HOLLOW)
  put(scatter(world, rng, BURIED.spring, 4, 13, taken, soft), SPRING)
  put(scatter(world, rng, BURIED.fossil, 4, 15, taken, soft), FOSSIL)
  put(scatter(world, rng, BURIED.vein, 3, 14, taken, (i) => world.kind[i] === ORE, 2), VEIN)
}

export function genWorld(seed: number, opts: GenOpts = PLAIN): World {
  // its own stream, so the terrain depends on the seed and the mine only
  const rng = makeRng(seed ^ 0x5eed)
  const world = emptyWorld()
  const { w, h } = world
  const warp = noise(rng, w, h, 3)
  const vein = noise(rng, w, h, 2)
  const patch = noise(rng, w, h, 4)
  const ground = BIOMES[opts.biome].ground
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - MID)
      const dy = Math.abs(y - MID)
      // between square and round rings
      const d = (Math.max(dx, dy) + Math.hypot(dx, dy)) / 2
      const r = d + warp(x, y) * 1.4
      let kind = ground(d >= 2.5 ? r + opts.hard : r, patch(x, y))
      if (d >= 2.5 && d < 19 && vein(x, y) > (opts.poor ? 0.62 : 0.5)) kind = ORE
      // the first ring is always soft, so the first bomb visibly opens the pit
      if (Math.max(dx, dy) <= 2) kind = DIRT
      setCell(world, y * w + x, kind)
    }
  }
  if (opts.biome === 'nam') {
    const spores = makeRng(seed ^ 0x40a5)
    for (let i = 0; i < world.kind.length; i++) if (cheb(i) >= 2.5 && next(spores) < 0.09 && world.kind[i] !== ORE) setCell(world, i, MUSH)
  }
  // a few coins within early reach whatever the noise did
  let near = 0
  while (near < 3) {
    const x = Math.floor(MID) - 3 + int(rng, 8)
    const y = Math.floor(MID) - 3 + int(rng, 8)
    if (Math.max(Math.abs(x - MID), Math.abs(y - MID)) <= 2) continue
    setCell(world, y * w + x, ORE)
    near++
  }
  const from = Math.floor((WORLD - PIT0) / 2)
  for (let y = from; y < from + PIT0; y++) for (let x = from; x < from + PIT0; x++) setCell(world, y * w + x, FLOOR)
  bury(world, seed, opts)
  return world
}
