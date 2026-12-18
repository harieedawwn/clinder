// 8×8 board ops. A board is a flat array of 64 ink numbers (0 = empty, 1..6 = ink), row-major.
import type { Cell } from './pieces'

export const N = 8
export type Board = number[]

export const emptyBoard = (): Board => new Array(N * N).fill(0)

export function canPlace(b: Board, cells: Cell[], x: number, y: number): boolean {
  for (const [cx, cy] of cells) {
    const px = x + cx
    const py = y + cy
    if (px < 0 || py < 0 || px >= N || py >= N || b[py * N + px]) return false
  }
  return true
}

/** All top-left positions where the piece fits. */
export function positions(b: Board, cells: Cell[]): Cell[] {
  const out: Cell[] = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canPlace(b, cells, x, y)) out.push([x, y])
  return out
}

export function fitsAnywhere(b: Board, cells: Cell[]): boolean {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canPlace(b, cells, x, y)) return true
  return false
}

export interface Lines { rows: number[]; cols: number[] }

/** Rows and columns that are full. */
export function fullLines(b: Board): Lines {
  const rows: number[] = []
  const cols: number[] = []
  for (let i = 0; i < N; i++) {
    let r = true
    let c = true
    for (let j = 0; j < N; j++) {
      if (!b[i * N + j]) r = false
      if (!b[j * N + i]) c = false
    }
    if (r) rows.push(i)
    if (c) cols.push(i)
  }
  return { rows, cols }
}

export const lineCount = (l: Lines) => l.rows.length + l.cols.length

/** Indices of cells covered by the lines (a row+column cross shares its centre once). */
export function lineCells(l: Lines): number[] {
  const set = new Set<number>()
  for (const r of l.rows) for (let j = 0; j < N; j++) set.add(r * N + j)
  for (const c of l.cols) for (let j = 0; j < N; j++) set.add(j * N + c)
  return [...set]
}

/** Writes the piece; returns the lines it completes (not yet cleared). */
export function place(b: Board, cells: Cell[], x: number, y: number, ink: number): Lines {
  for (const [cx, cy] of cells) b[(y + cy) * N + x + cx] = ink
  return fullLines(b)
}

export function clear(b: Board, l: Lines): void {
  for (const i of lineCells(l)) b[i] = 0
}

/** Lines that placing here would complete, without touching the board. */
export function wouldClear(b: Board, cells: Cell[], x: number, y: number): Lines {
  const t = b.slice()
  return place(t, cells, x, y, 1)
}

/** Count of occupied neighbours + walls around the piece: higher = snugger fit. */
export function snugness(b: Board, cells: Cell[], x: number, y: number): number {
  const own = new Set(cells.map(([cx, cy]) => (y + cy) * N + x + cx))
  let s = 0
  for (const [cx, cy] of cells) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const px = x + cx + dx
      const py = y + cy + dy
      if (px < 0 || py < 0 || px >= N || py >= N) s++
      else if (!own.has(py * N + px) && b[py * N + px]) s++
    }
  }
  return s
}
