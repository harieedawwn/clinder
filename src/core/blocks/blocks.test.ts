import { describe, expect, it } from 'vitest'
import { canPlace, emptyBoard, fullLines, lineCells, lineCount, N, place, type Board } from './board'
import { deal, placeableAll } from './dealer'
import { PIECES, type Cell } from './pieces'
import { makeRng, next, seedFrom } from './rng'
import { deserialize, newRun, placePiece, revive, serialize } from './run'
import { lineBonus, multiplier, newChain, stageOf, stepChain } from './score'

const fill = (b: Board, cells: number[]) => cells.forEach((i) => (b[i] = 1))

describe('pieces', () => {
  it('has the standard families with unique orientations', () => {
    const kinds = new Set(PIECES.map((p) => p.kind))
    for (const k of ['I1', 'I2', 'I3', 'I4', 'I5', 'O2', 'O3', 'L2', 'L3', 'T', 'S', 'C']) expect(kinds.has(k)).toBe(true)
    expect(PIECES.filter((p) => p.kind === 'L2')).toHaveLength(8)
    expect(PIECES.filter((p) => p.kind === 'I5')).toHaveLength(2)
    expect(PIECES.filter((p) => p.kind === 'O3')).toHaveLength(1)
  })
})

describe('board', () => {
  it('clears a row and a column crossing at one cell', () => {
    const b = emptyBoard()
    for (let x = 0; x < N; x++) if (x !== 3) b[2 * N + x] = 1
    for (let y = 0; y < N; y++) if (y !== 2) b[y * N + 3] = 1
    const l = place(b, [[0, 0]], 3, 2, 2)
    expect(l).toEqual({ rows: [2], cols: [3] })
    expect(lineCount(l)).toBe(2)
    expect(lineCells(l)).toHaveLength(15)
  })
  it('rejects out-of-bounds and overlap', () => {
    const b = emptyBoard()
    b[0] = 1
    expect(canPlace(b, [[0, 0], [1, 0]], 0, 0)).toBe(false)
    expect(canPlace(b, [[0, 0], [1, 0]], 7, 1)).toBe(false)
    expect(canPlace(b, [[0, 0], [1, 0]], 6, 1)).toBe(true)
  })
})

describe('score', () => {
  it('line bonus is 80·N + 50·N²', () => {
    expect(lineBonus(0)).toBe(0)
    expect(lineBonus(1)).toBe(130)
    expect(lineBonus(2)).toBe(360)
    expect(lineBonus(3)).toBe(690)
  })
  it('chain steps ×1 → ×1,5 → ×2 and caps at ×5', () => {
    const c = newChain()
    expect(stepChain(c, 1)).toBe(1)
    expect(stepChain(c, 0)).toBe(1)
    expect(stepChain(c, 0)).toBe(1)
    expect(stepChain(c, 1)).toBe(1.5)
    expect(stepChain(c, 2)).toBe(2)
    for (let i = 0; i < 10; i++) stepChain(c, 1)
    expect(multiplier(c.level)).toBe(5)
    expect(c.best).toBe(13)
  })
  it('three placements without a clear reset the chain', () => {
    const c = newChain()
    stepChain(c, 1)
    stepChain(c, 1)
    stepChain(c, 0)
    stepChain(c, 0)
    stepChain(c, 0)
    expect(c.level).toBe(0)
    expect(stepChain(c, 1)).toBe(1)
  })
  it('stages', () => {
    expect(stageOf(499)).toBe(0)
    expect(stageOf(500)).toBe(1)
    expect(stageOf(9000)).toBe(5)
  })
  it('a run scores cells + bonus × multiplier', () => {
    const run = newRun(1)
    run.board = emptyBoard()
    for (let x = 0; x < N - 1; x++) run.board[x] = 3
    run.tray = [{ id: 'I1-0', kind: 'I1', cells: [[0, 0]], ink: 2 }, null, { id: 'I1-0', kind: 'I1', cells: [[0, 0]], ink: 4 }]
    const r = placePiece(run, 0, 7, 0)
    expect(r.ok).toBe(true)
    expect(r.gained).toBe(10 + 130)
    expect(r.cleared).toHaveLength(8)
    expect(run.board.every((v) => v === 0)).toBe(true)
  })
})

describe('rng', () => {
  it('same seed gives the same pieces', () => {
    const a = newRun(seedFrom('2026-12-18'))
    const b = newRun(seedFrom('2026-12-18'))
    expect(a.tray.map((p) => p?.id)).toEqual(b.tray.map((p) => p?.id))
    const r1 = makeRng(7)
    const r2 = makeRng(7)
    for (let i = 0; i < 20; i++) expect(next(r1)).toBe(next(r2))
  })
  it('run survives JSON round-trip and continues identically', () => {
    const a = newRun(42)
    const b = deserialize(serialize(a))!
    const s = a.tray[0]!
    const [x, y] = [0, 0]
    placePiece(a, 0, x, y)
    placePiece(b, 0, x, y)
    expect(serialize(a)).toBe(serialize(b))
    expect(s).toBeTruthy()
  })
})

describe('dealer', () => {
  /** Independent brute force: does any 3-piece tray exist that can be fully placed? */
  function anyPlaceable(b: Board): boolean {
    const small = [...PIECES].sort((p, q) => p.cells.length - q.cells.length)
    const go = (bd: Board, d: number): boolean => {
      if (d === 3) return true
      for (const p of small) {
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          if (!canPlace(bd, p.cells, x, y)) continue
          const t = bd.slice()
          for (const [cx, cy] of p.cells) t[(y + cy) * N + x + cx] = 1
          const l = fullLines(t)
          for (const i of lineCells(l)) t[i] = 0
          if (go(t, d + 1)) return true
        }
      }
      return false
    }
    return go(b, 0)
  }

  it('never deals an unplaceable tray when a placeable one exists (500 random boards)', () => {
    const r = makeRng(99)
    let tight = 0
    for (let k = 0; k < 500; k++) {
      const b = emptyBoard()
      const density = 0.3 + next(r) * 0.62
      for (let i = 0; i < N * N; i++) if (next(r) < density) b[i] = 1
      // keep no full lines on a dealt board
      for (const i of lineCells(fullLines(b))) b[i] = 0
      const tray = deal(b, makeRng(k), { stage: k % 6 })
      const ok = placeableAll(b, tray.map((p) => p.cells as Cell[]))
      if (anyPlaceable(b)) expect(ok, `board ${k}`).toBe(true)
      else tight++
    }
    expect(tight).toBeLessThan(500)
  })

  it('revive clears the densest 3×3', () => {
    const run = newRun(3)
    run.board = emptyBoard()
    fill(run.board, [N * 5 + 5, N * 5 + 6, N * 6 + 5, N * 6 + 6, N * 7 + 7, 0])
    const out = revive(run)
    expect(out.length).toBeGreaterThanOrEqual(5)
    expect(run.board[N * 5 + 5]).toBe(0)
  })
})
