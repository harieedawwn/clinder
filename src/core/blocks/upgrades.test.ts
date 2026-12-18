import { describe, expect, it } from 'vitest'
import { emptyBoard, N, positions, wouldClear, lineCount, snugness, type Board } from './board'
import { PIECE_BY_ID, PIECES } from './pieces'
import { newRun, placePiece, serialize, deserialize, canMove, type RunState } from './run'
import { newChain, stepChain } from './score'
import { MAX_TOOLS, answerRevive, answerTool, canAsk, declineRevive, holdSlot, takeHold, useCell, useFreeRedeal, useRotate } from './tools'
import { MAX_ACTIVE, UPGRADES, effects, offer, pickUpgrade } from './upgrades'

const one = (ink = 1) => ({ id: 'I1-0', kind: 'I1', cells: PIECE_BY_ID.get('I1-0')!.cells, ink })

/** A fresh run with the given upgrades, an empty board and a tray of three single cells. */
function setup(up: string[] = [], seed = 1): RunState {
  const run = newRun(seed)
  run.up = up
  run.board = emptyBoard()
  run.tray = [one(1), one(2), one(3)]
  return run
}
const rowFill = (b: Board, y: number, gapAt: number, ink = 4) => {
  for (let x = 0; x < N; x++) if (x !== gapAt) b[y * N + x] = ink
}
const colFill = (b: Board, x: number, gapAt: number, ink = 4) => {
  for (let y = 0; y < N; y++) if (y !== gapAt) b[y * N + x] = ink
}

describe('registry', () => {
  it('has 15 entries with unique ids, names ≤ 2 words and the specified rarity split', () => {
    expect(UPGRADES).toHaveLength(15)
    expect(new Set(UPGRADES.map((u) => u.id)).size).toBe(15)
    for (const u of UPGRADES) expect(u.name.split(' ').length).toBeLessThanOrEqual(2)
    expect([0, 1, 2].map((r) => UPGRADES.filter((u) => u.rarity === r).length)).toEqual([6, 5, 4])
  })
})

describe('each upgrade', () => {
  it('Khối nhỏ: pieces of 1–3 cells weigh 25% more', () => {
    const f = effects({ up: ['khoi-nho'] })
    expect(f.weightMul(PIECE_BY_ID.get('I3-0')!)).toBe(1.25)
    expect(f.weightMul(PIECE_BY_ID.get('I4-0')!)).toBe(1)
  })
  it('Thêm điểm: +5 per placed cell', () => {
    const run = setup(['them-diem'])
    expect(placePiece(run, 0, 0, 0).gained).toBe(15)
  })
  it('Giữ chuỗi: the chain survives 3 placements without a clear, dies on the 4th', () => {
    const c = newChain()
    stepChain(c, 1, 4)
    for (let i = 0; i < 3; i++) stepChain(c, 0, 4)
    expect(c.level).toBe(1)
    stepChain(c, 0, 4)
    expect(c.level).toBe(0)
    expect(effects({ up: ['giu-chuoi'] }).window).toBe(4)
  })
  it('Xóa mép: an edge line is worth +60, an inner one is not', () => {
    const edge = setup(['xoa-mep'])
    rowFill(edge.board, 0, 3)
    expect(placePiece(edge, 0, 3, 0).gained).toBe(10 + 130 + 60)
    const inner = setup(['xoa-mep'])
    rowFill(inner.board, 3, 3)
    expect(placePiece(inner, 0, 3, 3).gained).toBe(10 + 130)
  })
  it('Bớt khó: 3×3 squares weigh half', () => {
    expect(effects({ up: ['bot-kho'] }).weightMul(PIECE_BY_ID.get('O3-0')!)).toBe(0.5)
    expect(effects({ up: ['bot-kho'] }).weightMul(PIECE_BY_ID.get('O2-0')!)).toBe(1)
  })
  it('Khối đơn: every 2nd tray gets a bonus 1-cell piece', () => {
    const run = newRun(5)
    run.up = ['khoi-don']
    expect(run.tray).toHaveLength(3)
    const lens: number[] = []
    for (let k = 0; k < 4 && !run.over; k++) {
      lens.push(run.tray.length)
      for (let s = 0; s < run.tray.length; s++) {
        const p = run.tray[s]
        if (!p || run.over) continue
        const at = positions(run.board, p.cells)[0]
        if (at) placePiece(run, s, at[0], at[1])
      }
    }
    expect(lens.slice(0, 3)).toEqual([3, 4, 3])
  })
  it('Xóa đôi: 2+ lines in one move score ×1,5 on the line bonus', () => {
    const run = setup(['xoa-doi'])
    rowFill(run.board, 3, 3)
    colFill(run.board, 3, 4)
    run.board[3 * N + 3] = 0
    run.board[4 * N + 3] = 0
    // placing at (3,3) completes row 3; column 3 still has a gap at row 4 -> fill it first
    run.board[4 * N + 3] = 4
    expect(placePiece(run, 0, 3, 3).gained).toBe(10 + Math.round(360 * 1.5))
  })
  it('Đổi tay: a free redeal on pickup and at each stage clear', () => {
    const run = setup()
    expect(pickUpgrade(run, 'doi-tay')).toBe(true)
    expect(run.redeals).toBe(1)
    run.score = 495
    const r = placePiece(run, 0, 0, 0)
    expect(r.stageUp).toBe(1)
    expect(run.redeals).toBe(2)
    const before = run.trays
    expect(useFreeRedeal(run)).toBe(true)
    expect(run.trays).toBe(before + 1)
    expect(run.redeals).toBe(1)
  })
  it('Giữ chỗ: tap to hold, tap the held piece to bring it back', () => {
    const run = setup(['giu-cho'])
    const first = run.tray[0]!
    expect(holdSlot(run, 0)).toBe(true)
    expect(run.hold).toBe(first)
    expect(run.tray[0]).toBeNull()
    expect(takeHold(run)).toBe(true)
    expect(run.tray[0]).toBe(first)
    expect(run.hold).toBeNull()
    expect(holdSlot(setup(), 0)).toBe(false)
  })
  it('Giữ chỗ: a held piece that fits keeps the run alive', () => {
    const run = setup(['giu-cho'])
    run.board = new Array(N * N).fill(1)
    run.board[0] = 0
    run.tray = [{ ...PIECE_BY_ID.get('O2-0')!, ink: 1 }, null, null]
    run.hold = one()
    expect(canMove(run)).toBe(true)
  })
  it('Lan ô: a row×column crossing also clears its 4 diagonal neighbours', () => {
    const run = setup(['lan-o'])
    rowFill(run.board, 3, 3)
    colFill(run.board, 3, 3)
    run.board[2 * N + 2] = 5
    run.board[4 * N + 4] = 5
    run.board[1 * N + 1] = 5
    const r = placePiece(run, 0, 3, 3)
    expect(lineCount(r.lines!)).toBe(2)
    expect(run.board[2 * N + 2]).toBe(0)
    expect(run.board[4 * N + 4]).toBe(0)
    expect(run.board[1 * N + 1]).toBe(5)
  })
  it('Khởi chuỗi: a new chain starts at ×2', () => {
    const run = setup(['khoi-chuoi'])
    rowFill(run.board, 3, 3)
    const r = placePiece(run, 0, 3, 3)
    expect(r.mult).toBe(2)
    expect(r.gained).toBe(10 + 260)
  })
  it('Nạp nhanh: a correct answer gives 2 uses', () => {
    const run = setup(['nap-nhanh'])
    expect(answerTool(run, 'cell', true)).toBe(true)
    expect(run.tools).toBe(1)
    expect(run.charge).toEqual({ tool: 'cell', n: 2 })
    run.board[0] = 1
    run.board[1] = 1
    expect(useCell(run, 0, 0)).toBe(true)
    expect(run.charge?.n).toBe(1)
    expect(useCell(run, 1, 0)).toBe(true)
    expect(run.charge).toBeNull()
  })
  it('Xóa sạch: emptying the board is +800 and keeps the chain', () => {
    const run = setup(['xoa-sach'])
    rowFill(run.board, 3, 3)
    const r = placePiece(run, 0, 3, 3)
    expect(r.gained).toBe(10 + 130 + 800)
    expect(run.chain.level).toBe(1)
  })
  it('Dọn hàng: a stage clear wipes the fullest row', () => {
    const run = setup(['don-hang'])
    rowFill(run.board, 5, 7)
    rowFill(run.board, 2, 0)
    run.board[2 * N + 1] = 0
    run.score = 495
    const r = placePiece(run, 0, 7, 7)
    expect(r.stageUp).toBe(1)
    expect(r.wipedRow).toBe(5)
    expect(r.wiped).toHaveLength(7)
    for (let x = 0; x < N; x++) expect(run.board[5 * N + x]).toBe(0)
    expect(run.board[2 * N + 2]).toBe(4)
  })
  it('Cứu thêm: +1 Cứu bàn, and each rescue also clears the 2 fullest rows', () => {
    const run = setup(['xoa-doi'])
    pickUpgrade(run, 'cuu-them')
    expect(run.revives).toBe(3)
    run.board = new Array(N * N).fill(1)
    run.board[0] = 0
    run.tray = [{ ...PIECE_BY_ID.get('O3-0')!, ink: 1 }, null, null]
    run.over = true
    const out = answerRevive(run, true)!
    expect(out.length).toBeGreaterThan(9 + 15)
    expect(run.revives).toBe(2)
    const emptyRows = Array.from({ length: N }, (_, y) => run.board.slice(y * N, y * N + N).every((v) => !v)).filter(Boolean)
    expect(emptyRows.length).toBeGreaterThanOrEqual(2)
  })
})

describe('offers and picks', () => {
  it('offers 3 distinct unowned cards, the same for the same run, new ones on reroll', () => {
    const run = setup(['them-diem'])
    const a = offer(run, 0)
    expect(a).toHaveLength(3)
    expect(new Set(a.map((u) => u.id)).size).toBe(3)
    expect(a.some((u) => u.id === 'them-diem')).toBe(false)
    expect(offer(run, 0).map((u) => u.id)).toEqual(a.map((u) => u.id))
    const seen = new Set<string>()
    for (let n = 0; n < 30; n++) offer(run, n).forEach((u) => seen.add(u.id))
    expect(seen.size).toBeGreaterThan(6)
    expect(offer(run, 1).map((u) => u.id)).not.toEqual(a.map((u) => u.id))
  })
  it('raising lifts every card one rarity (Hiếm stays Hiếm)', () => {
    const run = setup()
    const avg = (raise: boolean) => {
      let t = 0
      for (let n = 0; n < 40; n++) for (const u of offer(run, n, raise)) t += u.rarity
      return t
    }
    expect(avg(true)).toBeGreaterThan(avg(false))
    for (let n = 0; n < 40; n++) expect(offer(run, n, true).every((u) => u.rarity >= 1)).toBe(true)
  })
  it('never offers a 6th active upgrade and refuses duplicates', () => {
    const run = setup()
    UPGRADES.slice(0, MAX_ACTIVE).forEach((u) => expect(pickUpgrade(run, u.id)).toBe(true))
    expect(pickUpgrade(run, UPGRADES[8].id)).toBe(false)
    expect(run.up).toHaveLength(5)
    const r2 = setup()
    expect(pickUpgrade(r2, 'them-diem')).toBe(true)
    expect(pickUpgrade(r2, 'them-diem')).toBe(false)
  })
})

describe('tools and revive', () => {
  it('a wrong answer changes nothing at all', () => {
    const run = setup()
    const before = serialize(run)
    expect(answerTool(run, 'redeal', false)).toBe(false)
    expect(answerTool(run, 'rotate', false)).toBe(false)
    expect(serialize(run)).toBe(before)
  })
  it('at most 3 tool uses per run', () => {
    const run = setup()
    expect(answerTool(run, 'redeal', true)).toBe(true)
    expect(answerTool(run, 'rotate', true)).toBe(true)
    expect(useRotate(run, 0)).toBe(true)
    expect(answerTool(run, 'redeal', true)).toBe(true)
    expect(run.tools).toBe(MAX_TOOLS)
    expect(canAsk(run, 'cell')).toBe(false)
    expect(answerTool(run, 'cell', true)).toBe(false)
  })
  it('Xoay rotates only with a waiting charge', () => {
    const run = setup()
    run.tray[0] = { ...PIECE_BY_ID.get('I3-0')!, ink: 1 }
    expect(useRotate(run, 0)).toBe(false)
    answerTool(run, 'rotate', true)
    expect(useRotate(run, 0)).toBe(true)
    expect(run.tray[0]!.cells.some(([, y]) => y > 0)).toBe(true)
  })
  it('Cứu bàn: 2 per run; wrong or declined ends the run for good', () => {
    const jam = (): RunState => {
      const run = setup()
      run.board = new Array(N * N).fill(1)
      run.board[0] = 0
      run.tray = [{ ...PIECE_BY_ID.get('O2-0')!, ink: 1 }, null, null]
      run.over = true
      return run
    }
    const a = jam()
    expect(answerRevive(a, true)).not.toBeNull()
    expect(a.revives).toBe(1)
    a.over = true
    expect(answerRevive(a, true)).not.toBeNull()
    expect(a.revives).toBe(0)
    a.over = true
    expect(answerRevive(a, true)).toBeNull()
    const b = jam()
    const board = b.board.slice()
    expect(answerRevive(b, false)).toBeNull()
    expect(b.board).toEqual(board)
    expect(b.revives).toBe(0)
    const c = jam()
    declineRevive(c)
    expect(answerRevive(c, true)).toBeNull()
  })
  it('keeps the chain through a rescue', () => {
    const run = setup()
    run.chain.level = 3
    run.board = new Array(N * N).fill(1)
    run.board[0] = 0
    run.tray = [{ ...PIECE_BY_ID.get('O2-0')!, ink: 1 }, null, null]
    run.over = true
    answerRevive(run, true)
    expect(run.chain.level).toBe(3)
  })
})

describe('autosave', () => {
  it('round-trips upgrades, tools and charge, and fills defaults for old saves', () => {
    const run = setup(['them-diem', 'giu-cho'])
    answerTool(run, 'cell', true)
    run.hold = one(4)
    const back = deserialize(serialize(run))!
    expect(back.up).toEqual(['them-diem', 'giu-cho'])
    expect(back.tools).toBe(1)
    expect(back.charge).toEqual({ tool: 'cell', n: 1 })
    expect(serialize(back)).toBe(serialize(run))
    const old = JSON.parse(serialize(newRun(9)))
    for (const k of ['up', 'tools', 'revives', 'redeals', 'trays', 'charge']) delete old[k]
    const fresh = deserialize(JSON.stringify(old))!
    expect(fresh.up).toEqual([])
    expect(fresh.revives).toBe(2)
  })
})

describe('a seeded run', () => {
  /** Greedy bot: prefers moves that clear lines, then the snuggest spot. */
  function botMove(run: RunState): boolean {
    let best: { s: number; slot: number; x: number; y: number } | null = null
    run.tray.forEach((p, slot) => {
      if (!p) return
      for (const [x, y] of positions(run.board, p.cells)) {
        const s = lineCount(wouldClear(run.board, p.cells, x, y)) * 1000 + snugness(run.board, p.cells, x, y) - (y > 0 ? 0 : 0)
        if (!best || s > best.s) best = { s, slot, x, y }
      }
    })
    if (!best) return false
    const b = best as { slot: number; x: number; y: number }
    return placePiece(run, b.slot, b.x, b.y).ok
  }

  it('reaches stage 5 with picks and rescues; wrong answers never touch the board', () => {
    let reached = 0
    for (const seed of [11, 12, 13, 14, 15, 16]) {
      const run = newRun(seed)
      let nonce = 0
      for (let guard = 0; guard < 20000 && run.stage < 5; guard++) {
        const lvl = run.stage
        if (!botMove(run)) {
          const snap = JSON.stringify(run.board)
          expect(answerRevive(run, false) === null && JSON.stringify(run.board) === snap).toBe(true)
          break
        }
        if (run.stage > lvl && run.up.length < MAX_ACTIVE) pickUpgrade(run, offer(run, nonce++)[0].id)
        if (run.over && run.revives > 0) answerRevive(run, true)
        if (run.over) break
      }
      if (run.stage >= 5) reached++
    }
    expect(reached).toBeGreaterThan(0)
  })
})
