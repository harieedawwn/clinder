// One Xếp khối run: plain JSON-serialisable state + actions. The UI animates from the returned events.
import { canPlace, clear, emptyBoard, fitsAnywhere, lineCells, lineCount, N, place, type Board, type Lines } from './board'
import { deal, INKS, type TrayPiece } from './dealer'
import { PIECE_BY_ID, rotate, type PieceDef } from './pieces'
import { makeRng, next, type Rng } from './rng'
import { CELL_POINTS, lineBonus, newChain, stageOf, stepChain, type Chain } from './score'
import { effects } from './upgrades'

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
  /** Active upgrade ids (max 5, upgrades.ts). */
  up: string[]
  /** Tool uses spent (max 3 per run, tools.ts). */
  tools: number
  /** Cứu bàn left. */
  revives: number
  /** Free redeals banked (Đổi tay, Nạp nhanh). */
  redeals: number
  /** Trays dealt so far. */
  trays: number
  /** A paid-for tool waiting for its target (Xoay: a tray piece, Xóa ô: a cell). */
  charge: { tool: 'rotate' | 'cell'; n: number } | null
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
  /** Cells wiped by Dọn hàng at a stage clear, and their row. */
  wiped?: { i: number; ink: number }[]
  wipedRow?: number
  dealt?: boolean
  over?: boolean
}

export const MAX_REVIVES = 2

export function newRun(seed: number, day?: string): RunState {
  const run: RunState = {
    v: 1, seed, day, rng: makeRng(seed), board: emptyBoard(), tray: [], hold: null,
    score: 0, chain: newChain(), stage: 0, placed: 0, over: false,
    up: [], tools: 0, revives: MAX_REVIVES, redeals: 0, trays: 0, charge: null,
  }
  refill(run)
  return run
}

/** Deal a fresh tray (Khối đơn adds a 1-cell piece to every 2nd one). */
export function refill(run: RunState): void {
  const f = effects(run)
  run.trays++
  run.tray = deal(run.board, run.rng, { stage: run.stage, weight: (p, w) => w * f.weightMul(p) })
  if (f.single && run.trays % 2 === 0) {
    const one = PIECE_BY_ID.get('I1-0')!
    run.tray.push({ id: one.id, kind: one.kind, cells: one.cells, ink: 1 + Math.floor(next(run.rng) * INKS) })
  }
  run.over = !canMove(run)
}

export function canMove(run: RunState): boolean {
  const pieces = [...run.tray, run.hold].filter((p): p is TrayPiece => !!p)
  return pieces.some((p) => fitsAnywhere(run.board, p.cells))
}

const cellsOf = (b: Board, ids: number[]) => ids.filter((i) => b[i]).map((i) => ({ i, ink: b[i] }))

/** Diagonal neighbours of every row×column crossing (upgrade Lan ô). */
function spreadCells(l: Lines): number[] {
  const out = new Set<number>()
  for (const r of l.rows) {
    for (const c of l.cols) {
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = c + dx
        const y = r + dy
        if (x >= 0 && y >= 0 && x < N && y < N) out.add(y * N + x)
      }
    }
  }
  return [...out]
}

/** Empty the fullest row that still has a gap (Dọn hàng); returns what was wiped. */
function wipeFullest(b: Board): { row: number; cells: { i: number; ink: number }[] } | null {
  let row = -1
  let best = 0
  for (let y = 0; y < N; y++) {
    let c = 0
    for (let x = 0; x < N; x++) if (b[y * N + x]) c++
    if (c > best) {
      best = c
      row = y
    }
  }
  if (row < 0) return null
  const cells = cellsOf(b, Array.from({ length: N }, (_, x) => row * N + x))
  for (const { i } of cells) b[i] = 0
  return { row, cells }
}

/** Place tray[slot] with its top-left cell at (x, y). Upgrades apply from run.up. */
export function placePiece(run: RunState, slot: number, x: number, y: number): MoveResult {
  const piece = run.tray[slot]
  if (!piece || run.over || !canPlace(run.board, piece.cells, x, y)) return { ok: false }
  const f = effects(run)
  const lines = place(run.board, piece.cells, x, y, piece.ink)
  const n = lineCount(lines)
  const ids = lineCells(lines)
  if (f.spread && lines.rows.length && lines.cols.length) for (const i of spreadCells(lines)) if (!ids.includes(i)) ids.push(i)
  const cleared = cellsOf(run.board, ids)
  clear(run.board, lines)
  for (const i of ids) run.board[i] = 0
  const mult = stepChain(run.chain, n, f.window, f.start)
  const edge = lines.rows.filter((r) => r === 0 || r === N - 1).length + lines.cols.filter((c) => c === 0 || c === N - 1).length
  const emptied = n > 0 && run.board.every((v) => !v)
  const gained =
    piece.cells.length * (CELL_POINTS + f.cellBonus) +
    Math.round(lineBonus(n) * mult * (n >= 2 ? f.multi : 1)) +
    edge * f.edge +
    (emptied ? f.empty : 0)
  run.score += gained
  run.placed++
  run.tray[slot] = null
  const before = run.stage
  run.stage = stageOf(run.score)
  const stageUp = run.stage > before ? run.stage : undefined
  let wiped: ReturnType<typeof wipeFullest> = null
  if (stageUp) {
    if (f.stageRedeal) run.redeals++
    if (f.wipeRow) wiped = wipeFullest(run.board)
  }
  let dealt = false
  if (run.tray.every((p) => !p)) {
    refill(run)
    dealt = true
  } else run.over = !canMove(run)
  return { ok: true, piece, x, y, lines, cleared, gained, mult, stageUp, wiped: wiped?.cells, wipedRow: wiped?.row, dealt, over: run.over }
}

// ---- Low-level tool actions and revive (limits and questions live in tools.ts) ----

/** Rotate a tray piece 90° clockwise. */
export function rotateSlot(run: RunState, slot: number): boolean {
  const p = run.tray[slot]
  if (!p) return false
  p.cells = rotate(p.cells)
  run.over = !canMove(run)
  return true
}

/** Throw away the tray and deal a fresh one. */
export function redeal(run: RunState): void {
  refill(run)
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
  if (run.tray.every((t) => !t)) refill(run)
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

const validPiece = (p: TrayPiece): boolean =>
  !!p && typeof p.id === 'string' && Number.isInteger(p.ink) && p.ink >= 1 && p.ink <= INKS &&
  Array.isArray(p.cells) && p.cells.length > 0 && p.cells.every((c) => Array.isArray(c) && Number.isInteger(c[0]) && Number.isInteger(c[1]))

export const serialize = (run: RunState) => JSON.stringify(run)

export function deserialize(text: string): RunState | null {
  try {
    const r = JSON.parse(text) as RunState
    if (r?.v !== 1 || !Array.isArray(r.board) || r.board.length !== N * N || !Array.isArray(r.tray)) return null
    // a hand-edited or half-written save must not crash the game: validate what the renderer and engine index into
    if (!r.board.every((v) => Number.isInteger(v) && v >= 0 && v <= INKS)) return null
    if (!r.tray.every((p) => p === null || validPiece(p))) return null
    if (r.hold != null && !validPiece(r.hold)) return null
    if (typeof r.score !== 'number' || !(r.score >= 0) || typeof r.rng?.s !== 'number') return null
    // runs saved before upgrades existed
    r.up ??= []
    r.tools ??= 0
    r.revives ??= MAX_REVIVES
    r.redeals ??= 0
    r.trays ??= 1
    r.charge ??= null
    return r
  } catch {
    return null
  }
}

export type { PieceDef, TrayPiece }
