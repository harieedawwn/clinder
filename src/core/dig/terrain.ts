// Terrain kinds and the world's cell arrays. The seeded map itself is built in gen.ts.
import { WORLD } from './config'

export const FLOOR = 0
export const DIRT = 1
export const GRAVEL = 2
export const STONE = 3
export const ORE = 4
export const ICE = 5
export const METAL = 6
export const CORE = 7
/** Sa mạc: slides into the pit when a blast shakes it. */
export const SAND = 8
/** Núi lửa: leaves lava behind. */
export const HOT = 9
/** Mỏ cổ: the walls round the vaults. */
export const WALL = 10
/** Rừng nấm: a mushroom that bounces blasts. */
export const MUSH = 11

/** Layers of each kind, indexed by kind. */
export const LAYERS = [0, 1, 2, 3, 3, 2, 5, 8, 2, 3, 6, 1] as const
export const TERRAIN_NAMES = ['nền', 'đất', 'sỏi', 'đá', 'quặng', 'băng', 'kim loại', 'lõi pha lê', 'cát', 'đá nóng', 'tường cổ', 'nấm'] as const

/** Things buried in a terrain cell, found by breaking it. */
export const NOTHING = 0
export const CHEST = 1
/** A rock with a bomb inside: chain fuel. */
export const HOLLOW = 2
export const SPRING = 3
export const FOSSIL = 4
/** A rare vein: an ore cell worth much more. */
export const VEIN = 5
/** A walled chest that always holds a relic. */
export const VAULT = 6

/** Cells are row-major; `kind` 0 is pit floor, `ink` 0 is an empty floor cell. */
export interface World {
  w: number
  h: number
  kind: number[]
  hp: number[]
  ink: number[]
  /** What is buried in each cell (terrain cells only). */
  find: number[]
  /** Floor cells that erupt after the next placement. */
  lava: number[]
}

export function emptyWorld(kind: number = DIRT, w: number = WORLD, h: number = WORLD): World {
  const n = w * h
  return { w, h, kind: new Array(n).fill(kind), hp: new Array(n).fill(LAYERS[kind]), ink: new Array(n).fill(0), find: new Array(n).fill(0), lava: [] }
}

export function setCell(world: World, i: number, kind: number): void {
  world.kind[i] = kind
  world.hp[i] = LAYERS[kind]
  if (kind === FLOOR) world.find[i] = NOTHING
}

export const area = (world: World): number => world.kind.reduce((n, k) => n + (k === FLOOR ? 1 : 0), 0)

export const isChest = (find: number): boolean => find === CHEST || find === VAULT
