import type { World } from '../terrain'

/** 0 up, 1 right, 2 down, 3 left: the direction the bomb was dragged in. */
export type Dir = 0 | 1 | 2 | 3
export const STEP: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]

export const BOMB_IDS = [
  'phao', 'tron', 'day', 'cot',
  'chuthap', 'cheo', 'khoan', 'chum', 'hengio',
  'daychuyen', 'tu', 'nhiet', 'song', 'lan', 'nay',
  'tenlua', 'hoden', 'phale', 'muabom', 'tia', 'diachan', 'nhanban',
  'hatnhan', 'phanvatchat',
] as const
export type BombId = (typeof BOMB_IDS)[number]

/** 0-based level: index into the per-level tables. */
export type Lv = 0 | 1 | 2

/** What one blast does, before it is applied. */
export interface Plan {
  /** Cell index → layers of damage. 0 still clears a placed block and sets off a bomb. */
  hits: Map<number, number>
  /** Impact points, for the renderer (minis, strikes, bounces, the rocket's target). */
  centres: number[]
  /** Damage ×3 on metal and ice. */
  hot?: boolean
  /** Ore broken by this blast pays this many times. */
  oreMult?: number
  /** Coins for every terrain cell this blast breaks. */
  crystal?: number
  /** Also sets off every armed bomb within this Chebyshev distance of the origin. */
  reach?: number
  /** Mushrooms that threw the blast on: [mushroom, where it landed]. */
  bounces?: [number, number][]
}

/** What the run adds to a bomb. */
export interface PlanCtx {
  /** Núi băng: rolling and bouncing bombs go twice as far. */
  far?: boolean
  /** La bàn: the cell a rocket homes on. */
  target?: number
  /** Nấm phát sáng: bounces hit one layer harder. */
  bounceUp?: number
}

export interface BombDef {
  id: BombId
  name: string
  tier: 1 | 2 | 3 | 4 | 5
  /** The direction matters: the UI asks for a drag. */
  aimed?: boolean
  plan: (world: World, at: number, dir: Dir, lv: Lv, ctx: PlanCtx) => Plan
}
