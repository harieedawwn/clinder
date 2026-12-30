// Run state (plain JSON) and the event stream the renderer animates from.
import type { BiomeId } from './biomes'
import type { BombId, Dir, Lv, Clone } from './bombs'
import type { Contract, ContractId } from './contracts'
import type { RelicId } from './relics'
import type { StyleId } from './styles'
import type { TrayPiece } from './dealer'
import type { LearnState } from './learn'
import type { Rng } from './rng'
import type { World } from './terrain'

export interface Armed {
  type: BombId
  at: number
  dir: Dir
  /** Bom hẹn giờ: placements left. */
  timer?: number
}

export interface Ask {
  mode: 'burst' | 'rescue'
  /** Questions still to answer, the current one included. */
  left: number
  /** Correct answers so far in this burst. */
  right: number
  item: string
  /** Học giả: picks earned by streaks in this burst. */
  bonus?: number
}

export interface Offer {
  tier: number
  choices: BombId[]
}

export interface Stats {
  placed: number
  lines: number
  bombs: number
  /** Terrain cells destroyed. */
  broken: number
  chests: number
  bestChain: number
  bestStreak: number
  questions: number
}

export interface RunState {
  v: 2
  seed: number
  rng: Rng
  world: World
  biome: BiomeId
  style: StyleId | null
  /** Độ sâu 0–10. */
  depth: number
  /** The day of a "Mỏ hôm nay" run. */
  daily: string | null
  relics: RelicId[]
  /** A relic on the Xưởng shelf, now and then. */
  shelf: RelicId | null
  /** Rescues left. */
  rescues: number
  /** Việc phụ still on offer. */
  contracts: ContractId[]
  contract: Contract | null
  /** Pieces dealt so far (Khuôn đúc). */
  dealt: number
  /** Sổ tay: missed items that pay when answered right. */
  owed: string[]
  armed: Armed[]
  inv: BombId[]
  slots: number
  /** Xưởng upgrades per bomb type: 2 or 3 (missing = 1). */
  levels: Partial<Record<BombId, number>>
  tray: (TrayPiece | null)[]
  bags: Record<string, string[]>
  recent: string[]
  energy: number
  charges: number
  boost: number
  coins: number
  rerolls: number
  /** Consecutive placements that cleared a line. */
  combo: number
  /** Consecutive correct answers. */
  streak: number
  /** Placements since the last line clear. */
  dry: number
  learn: LearnState
  ask: Ask | null
  offer: Offer | null
  /** Bomb picks still owed, the shown offer included. */
  picks: number
  lastBomb: Clone | null
  /** A rescue bomb has been granted and not yet exploded. */
  rescued: boolean
  status: 'playing' | 'over'
  /** Phá đảo reached; play goes on endlessly. */
  won: boolean
  score: number
  /** Time played, added by the UI. */
  playMs: number
  stats: Stats
}

export interface HitCell {
  i: number
  /** Terrain kind before the blast (0 = pit floor). */
  kind: number
  /** Layers removed. */
  peeled: number
  /** The terrain cell is now pit floor. */
  broke: boolean
  /** Ink of the placed block that was blown away, or 0. */
  ink: number
}

export type CoinSource = 'ore' | 'line' | 'chain' | 'streak' | 'skip' | 'chest' | 'find' | 'contract' | 'interest' | 'notebook'

export type DigEvent =
  | { e: 'dealt'; tray: TrayPiece[] }
  /** Xẻng gãy: a piece joins the tray; used slots are null. */
  | { e: 'shovel'; tray: (TrayPiece | null)[] }
  | { e: 'placed'; slot: number; cells: number[]; ink: number }
  | { e: 'cleared'; runs: number[][]; cells: { i: number; ink: number }[]; energy: number; combo: number; mult: number }
  | { e: 'charged'; charges: number; full: boolean }
  | { e: 'coins'; amount: number; from: CoinSource }
  | { e: 'armed'; type: BombId; at: number; dir: Dir; timer?: number }
  | { e: 'tick'; at: number; left: number }
  | {
      e: 'exploded'
      type: BombId
      /** What actually blew up (differs from `type` for Nhân bản). */
      shape: BombId
      lv: Lv
      at: number
      dir: Dir
      /** 0 for the first bomb of the chain. */
      chain: number
      centres: number[]
      cells: HitCell[]
      layersPeeled: number
      coins: number
      /** The half-strength second blast of Ngòi kép. */
      echo?: boolean
      /** Mushrooms that threw the blast on: [mushroom, where it landed]. */
      bounces?: [number, number][]
    }
  /** Ground broken or thinned outside a bomb blast. */
  | { e: 'worn'; cells: HitCell[]; by: 'seep' | 'spring' }
  | { e: 'erupted'; centres: number[]; cells: HitCell[] }
  /** Sa mạc: sand from `from` slid into pit cell `at`. */
  | { e: 'collapsed'; from: number; at: number }
  /** Tổ ong: the bombs on `parts` joined the one on `at`. */
  | { e: 'merged'; at: number; parts: number[]; type: BombId }
  | { e: 'regrown'; at: number }
  | { e: 'found'; what: 'chest' | 'hollow' | 'spring' | 'fossil' | 'vein'; at: number; bomb?: BombId; fossil?: number }
  | { e: 'relic'; id: RelicId }
  | { e: 'contract'; id: ContractId; have: number; done: boolean }
  | { e: 'asked'; item: string; mode: 'burst' | 'rescue'; left: number }
  | { e: 'answered'; item: string; score: number; right: boolean; mode: 'burst' | 'rescue' }
  | { e: 'offer'; tier: number; choices: BombId[] }
  | { e: 'gotBomb'; type: BombId }
  | { e: 'bought'; what: 'level' | 'slot' | 'reroll' | 'boost' | 'relic'; type?: BombId }
  | { e: 'phaDao'; mastered: number; total: number }
  | { e: 'stuck' }
  | { e: 'rescued'; type: BombId }
  | { e: 'over' }
