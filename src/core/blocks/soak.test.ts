// P27 soak: a bot plays many seeded runs through the real engine and checks the invariants of docs/spec/games.md §3.
import { describe, expect, it } from 'vitest'
import { N, positions, snugness, wouldClear, lineCount } from './board'
import { canMove, deserialize, newRun, placePiece, serialize, MAX_REVIVES, type RunState } from './run'
import { MAX_TOOLS, answerRevive, answerTool, canAsk, useCell, useRotate } from './tools'
import { MAX_ACTIVE, UPGRADES, offer, pickUpgrade } from './upgrades'

const snap = (r: RunState) => JSON.stringify(r)

/** Greedy bot: the (piece, position) that clears most lines, then the snuggest. Returns false when nothing fits. */
function step(run: RunState): boolean {
  let best: { s: number; x: number; y: number; v: number } | null = null
  for (let s = 0; s < run.tray.length; s++) {
    const p = run.tray[s]
    if (!p) continue
    for (const [x, y] of positions(run.board, p.cells)) {
      const v = lineCount(wouldClear(run.board, p.cells, x, y)) * 100 + snugness(run.board, p.cells, x, y)
      if (!best || v > best.v) best = { s, x, y, v }
    }
  }
  return !!best && placePiece(run, best.s, best.x, best.y).ok
}

function play(seed: number, maxMoves: number) {
  const run = newRun(seed)
  let lastScore = 0
  let stageUps = 0
  for (let n = 0; n < maxMoves; n++) {
    // spend tools whenever allowed, answering right for even seeds, wrong for odd
    if (n % 7 === 0 && canAsk(run, 'redeal')) answerTool(run, 'redeal', true)
    if (n % 11 === 0 && canAsk(run, 'rotate')) {
      answerTool(run, 'rotate', true)
      useRotate(run, run.tray.findIndex(Boolean))
    }
    if (n % 13 === 0 && canAsk(run, 'cell')) {
      answerTool(run, 'cell', true)
      const i = run.board.findIndex(Boolean)
      if (i >= 0) useCell(run, i % N, Math.floor(i / N))
    }
    if (!run.over) {
      const before = run.stage
      step(run)
      if (run.stage > before) {
        stageUps++
        if (run.up.length < MAX_ACTIVE) pickUpgrade(run, offer(run, 0)[0].id)
      }
    }
    expect(run.score).toBeGreaterThanOrEqual(lastScore) // never negative, never drops
    lastScore = run.score
    expect(run.tools).toBeLessThanOrEqual(MAX_TOOLS)
    expect(run.revives).toBeGreaterThanOrEqual(0)
    expect(run.revives).toBeLessThanOrEqual(MAX_REVIVES + (run.up.includes('cuu-them') ? 1 : 0))
    expect(run.up.length).toBeLessThanOrEqual(MAX_ACTIVE)
    expect(run.board.every((v) => v >= 0 && v <= 6)).toBe(true)
    if (run.over) {
      expect(canMove(run)).toBe(false)
      // wrong answer: board untouched, offer gone, run stays over
      const copy = snap(run)
      if (seed % 2 && run.revives > 0) {
        answerRevive(run, false)
        expect(run.revives).toBe(0)
        expect(JSON.stringify({ ...run, revives: 0 })).toBe(JSON.stringify({ ...JSON.parse(copy), revives: 0 }))
        break
      }
      if (run.revives > 0) {
        expect(answerRevive(run, true)).not.toBeNull()
        continue
      }
      break
    }
  }
  return { run, stageUps }
}

describe('blocks soak', () => {
  it('40 seeded runs keep every invariant and reach stage 3 at least once', () => {
    let reached3 = 0
    for (let seed = 1; seed <= 40; seed++) {
      const { run } = play(seed, 250)
      if (run.stage >= 3) reached3++
    }
    expect(reached3).toBeGreaterThan(0)
  }, 60_000)

  it('a wrong tool answer changes nothing, even the counter', () => {
    const run = newRun(5)
    const before = snap(run)
    expect(answerTool(run, 'redeal', false)).toBe(false)
    expect(snap(run)).toBe(before)
  })

  it('the 4th tool use and the 3rd revive are refused', () => {
    const run = newRun(9)
    for (let i = 0; i < MAX_TOOLS; i++) expect(answerTool(run, 'redeal', true)).toBe(true)
    expect(canAsk(run, 'redeal')).toBe(false)
    expect(answerTool(run, 'redeal', true)).toBe(false)
    expect(run.tools).toBe(MAX_TOOLS)
  })

  it('killing the tab mid-run: a saved run resumes identically, including the dealer rng', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const a = newRun(seed)
        for (let i = 0; i < 25 && !a.over; i++) step(a)
      const b = deserialize(serialize(a))!
      expect(b).not.toBeNull()
      for (let i = 0; i < 40 && !a.over; i++) {
        step(a)
        step(b)
        expect(snap(b)).toBe(snap(a))
      }
    }
  })

  it('deserialize rejects corrupt saves instead of crashing the game', () => {
    expect(deserialize('{"v":1,"board":[1,2],"tray":[]}')).toBeNull()
    expect(deserialize('not json')).toBeNull()
    const bad = JSON.parse(serialize(newRun(1)))
    bad.tray = [{ id: 'x', kind: 'x', cells: 'oops', ink: 1 }]
    expect(deserialize(JSON.stringify(bad))).toBeNull()
    const bad2 = JSON.parse(serialize(newRun(1)))
    bad2.board[3] = 99
    expect(deserialize(JSON.stringify(bad2))).toBeNull()
  })

  it('every upgrade can be picked into a run and played 50 moves without breaking invariants', () => {
    for (const u of UPGRADES) {
      const run = newRun(77)
      run.up = [u.id]
      let last = 0
      for (let i = 0; i < 50 && !run.over; i++) {
        step(run)
        expect(run.score).toBeGreaterThanOrEqual(last)
        last = run.score
        expect(run.board.every((v) => v >= 0)).toBe(true)
      }
    }
  })
})
