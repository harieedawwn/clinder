// One Xếp khối run: plain JSON-serialisable state + actions. The UI animates from the returned events.
import { canPlace, clear, emptyBoard, fitsAnywhere, lineCells, lineCount, N, place, type Board, type Lines } from './board'
import { deal, type DealOptions, type TrayPiece } from './dealer'
import { rotate, type PieceDef } from './pieces'
import { makeRng, type Rng } from './rng'
import { CELL_POINTS, lineBonus, newChain, stageOf, stepChain, type Chain } from './score'

export interface RunState {
  v: 1
  seed: number
  rng: Rng
  board: Board
  tray: (TrayPiece | null)[]
  /** Hold slot (upgrade "Giữ khối" in P26); null when empty or not unlocked. */
  hold: TrayPiece | null
  score: number
  chain: Chain
  /** Stage index reached (0..5). 5 = Hoàn thành; play continues endless. */
  stage: number
  placed: number
  over: boolean
  /** Set for a "Lượt ngày" run: the local date it was seeded with. */
  day?: string
}

/** Upgrade hooks for P26. All optional. */
export interface RunHooks {
  weight?: DealOptions['weight']
  helpRate?: number
  /** Change the points of a move (after the multiplier). */
  score?: (base: { cells: number; lines: number; bonus: number; mult: number }, run: RunState) => number
}

export interface MoveResult {
  ok: boolean
  piece?: TrayPiece
  x?: number
  y?: number
  lines?: Lines
  /** Cells cleared with the ink they had (for the sweep/flakes). */
  cleared?: { i: number; ink: number }[]
  gained?: number
  mult?: number
  /** Stage index reached by this move, if it crossed a threshold. */
  stageUp?: number
  dealt?: boolean
  over?: boolean
}

export function newRun(seed: number, hooks: RunHooks = {}, day?: string): RunState {
  const run: RunState = {
    v: 1, seed, day, rng: makeRng(seed), board: emptyBoard(), tray: [], hold: null,
    score: 0, chain: newChain(), stage: 0, placed: 0, over: false,
  }
  refill(run, hooks)
  return run
}

const dealOpts = (run: RunState, h: RunHooks): DealOptions => ({ stage: run.stage, weight: h.weight, helpRate: h.helpRate })

function refill(run: RunState, h: RunHooks): void {
  run.tray = deal(run.board, run.rng, dealOpts(run, h))
  run.over = !canMove(run)
}

export function canMove(run: RunState): boolean {
  const pieces = [...run.tray, run.hold].filter((p): p is TrayPiece => !!p)
  return pieces.some((p) => fitsAnywhere(run.board, p.cells))
}

/** Place tray[slot] with its top-left cell at (x, y). */
export function placePiece(run: RunState, slot: number, x: number, y: number, h: RunHooks = {}): MoveResult {
  const piece = run.tray[slot]
  if (!piece || run.over || !canPlace(run.board, piece.cells, x, y)) return { ok: false }
  const lines = place(run.board, piece.cells, x, y, piece.ink)
  const n = lineCount(lines)
  const cleared = lineCells(lines).map((i) => ({ i, ink: run.board[i] }))
  clear(run.board, lines)
  const mult = stepChain(run.chain, n)
  const bonus = lineBonus(n)
  let gained = piece.cells.length * CELL_POINTS + Math.round(bonus * mult)
  if (h.score) gained = h.score({ cells: piece.cells.length, lines: n, bonus, mult }, run)
  run.score += gained
  run.placed++
  run.tray[slot] = null
  const before = run.stage
  run.stage = stageOf(run.score)
  let dealt = false
  if (run.tray.every((p) => !p)) {
    refill(run, h)
    dealt = true
  } else run.over = !canMove(run)
  return { ok: true, piece, x, y, lines, cleared, gained, mult, stageUp: run.stage > before ? run.stage : undefined, dealt, over: run.over }
}

// ---- Tool actions and revive (P26 wires them to upgrades/answers) ----

/** Rotate a tray piece 90° clockwise. */
export function rotateSlot(run: RunState, slot: number): boolean {
  const p = run.tray[slot]
  if (!p) return false
  p.cells = rotate(p.cells)
  run.over = !canMove(run)
  return true
}

/** Throw away the tray and deal a fresh one. */
export function redeal(run: RunState, h: RunHooks = {}): void {
  refill(run, h)
}

/** Empty one cell. */
export function removeCell(run: RunState, x: number, y: number): boolean {
  const i = y * N + x
  if (x < 0 || y < 0 || x >= N || y >= N || !run.board[i]) return false
  run.board[i] = 0
  run.over = !canMove(run)
  return true
}

/** Swap tray[slot] with the hold slot. */
export function swapHold(run: RunState, slot: number): boolean {
  const p = run.tray[slot]
  if (!p && !run.hold) return false
  run.tray[slot] = run.hold
  run.hold = p
  if (run.tray.every((t) => !t)) refill(run, {})
  return true
}

/** Clear the densest 3×3 area. Returns the cleared cells. */
export function revive(run: RunState): { i: number; ink: number }[] {
  let best = -1
  let at = 0
  for (let y = 0; y <= N - 3; y++) {
    for (let x = 0; x <= N - 3; x++) {
      let c = 0
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (run.board[(y + dy) * N + x + dx]) c++
      if (c > best) {
        best = c
        at = y * N + x
      }
    }
  }
  const out: { i: number; ink: number }[] = []
  for (let dy = 0; dy < 3; dy++) {
    for (let dx = 0; dx < 3; dx++) {
      const i = at + dy * N + dx
      if (run.board[i]) out.push({ i, ink: run.board[i] })
      run.board[i] = 0
    }
  }
  run.over = !canMove(run)
  return out
}

export const serialize = (run: RunState) => JSON.stringify(run)

export function deserialize(text: string): RunState | null {
  try {
    const r = JSON.parse(text) as RunState
    if (r?.v !== 1 || !Array.isArray(r.board) || r.board.length !== N * N || !Array.isArray(r.tray)) return null
    return r
  } catch {
    return null
  }
}

export type { PieceDef, TrayPiece }
