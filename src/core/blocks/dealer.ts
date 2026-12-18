// Smart dealer (docs/spec/games.md §3.1): trays that can be fully placed, often with one piece that helps.
import { canPlace, clear, fitsAnywhere, fullLines, lineCount, N, positions, snugness, wouldClear, type Board } from './board'
import { PIECES, type Cell, type PieceDef } from './pieces'
import { int, next, type Rng } from './rng'

export interface TrayPiece {
  id: string
  kind: string
  cells: Cell[]
  /** 1..6 highlighter ink. */
  ink: number
}

export interface DealOptions {
  /** Stage index (0-based, from stageOf). Hard pieces grow in share from the third stage. */
  stage: number
  /** Share of trays that include a helping piece (default .7). */
  helpRate?: number
  /** Upgrade hook: change a piece's deal weight. */
  weight?: (p: PieceDef, base: number) => number
}

export const INKS = 6
const ATTEMPTS = 14

export function pieceWeight(p: PieceDef, o: DealOptions): number {
  let w = p.weight
  if (p.hard && o.stage >= 2) w *= 1 + 0.5 * (o.stage - 1)
  return o.weight ? Math.max(0, o.weight(p, w)) : w
}

function pick(rng: Rng, list: PieceDef[], o: DealOptions): PieceDef {
  const ws = list.map((p) => pieceWeight(p, o))
  let r = next(rng) * ws.reduce((a, b) => a + b, 0)
  for (let i = 0; i < list.length; i++) if ((r -= ws[i]) < 0) return list[i]
  return list[list.length - 1]
}

/** True if all pieces can be placed in some order (lines clear between placements). */
export function placeableAll(b: Board, pieces: Cell[][]): boolean {
  if (!pieces.length) return true
  for (let i = 0; i < pieces.length; i++) {
    const rest = pieces.filter((_, j) => j !== i)
    // skip a repeated identical shape: same subtree
    if (pieces.findIndex((p) => p === pieces[i]) !== i) continue
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (!canPlace(b, pieces[i], x, y)) continue
        const t = b.slice()
        for (const [cx, cy] of pieces[i]) t[(y + cy) * N + x + cx] = 1
        const l = fullLines(t)
        if (lineCount(l)) clear(t, l)
        if (placeableAll(t, rest)) return true
      }
    }
  }
  return false
}

/** Pieces with a placement that completes a line, else the snuggest fits. */
function helpers(b: Board): PieceDef[] {
  const clearing: PieceDef[] = []
  let best = 0
  let snug: PieceDef[] = []
  for (const p of PIECES) {
    let fits = false
    let clears = false
    let s = 0
    for (const [x, y] of positions(b, p.cells)) {
      fits = true
      if (lineCount(wouldClear(b, p.cells, x, y))) clears = true
      s = Math.max(s, snugness(b, p.cells, x, y) / p.cells.length)
    }
    if (!fits) continue
    if (clears) clearing.push(p)
    if (s > best + 1e-9) {
      best = s
      snug = [p]
    } else if (Math.abs(s - best) < 1e-9) snug.push(p)
  }
  return clearing.length ? clearing : snug
}

/** Depth-first search for any sequence of up to 3 placeable pieces, smallest pieces first. */
function fallback(b: Board): PieceDef[] {
  const order = [...PIECES].sort((a, c) => a.cells.length - c.cells.length)
  let best: PieceDef[] = []
  const go = (bd: Board, seq: PieceDef[]): boolean => {
    if (seq.length > best.length) best = seq
    if (seq.length === 3) return true
    for (const p of order) {
      for (const [x, y] of positions(bd, p.cells)) {
        const t = bd.slice()
        for (const [cx, cy] of p.cells) t[(y + cy) * N + x + cx] = 1
        const l = fullLines(t)
        if (lineCount(l)) clear(t, l)
        if (go(t, [...seq, p])) return true
      }
    }
    return false
  }
  go(b, [])
  return best
}

function shuffle<T>(rng: Rng, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(rng, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function withInks(rng: Rng, defs: PieceDef[]): TrayPiece[] {
  const inks = shuffle(rng, [1, 2, 3, 4, 5, 6])
  return defs.map((p, i) => ({ id: p.id, kind: p.kind, cells: p.cells, ink: inks[i % INKS] }))
}

/**
 * Deal 3 pieces. Never returns a tray with no legal first move unless no piece fits at all
 * (the board is genuinely full: game over).
 */
export function deal(b: Board, rng: Rng, o: DealOptions): TrayPiece[] {
  const fitting = PIECES.filter((p) => fitsAnywhere(b, p.cells))
  if (!fitting.length) return withInks(rng, [pick(rng, PIECES, o), pick(rng, PIECES, o), pick(rng, PIECES, o)])
  const help = next(rng) < (o.helpRate ?? 0.7) ? helpers(b) : []
  for (let a = 0; a < ATTEMPTS; a++) {
    const tray: PieceDef[] = []
    if (help.length && a < ATTEMPTS / 2) tray.push(pick(rng, help, o))
    // later attempts draw only from pieces that fit somewhere: tight boards still get variety
    const pool = a < ATTEMPTS / 2 ? PIECES : fitting
    while (tray.length < 3) tray.push(pick(rng, pool, o))
    if (tray.every((p) => fitting.includes(p)) && placeableAll(b, tray.map((p) => p.cells))) return withInks(rng, shuffle(rng, tray))
  }
  const seq = fallback(b)
  while (seq.length < 3) seq.push(pick(rng, fitting, o))
  return withInks(rng, shuffle(rng, seq))
}
