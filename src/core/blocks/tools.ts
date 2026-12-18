// Tools, hold and Cứu bàn (docs/spec/games.md §3.3). A tool costs one correct answer; a wrong answer changes nothing.
import { fitsAnywhere, N } from './board'
import { MAX_REVIVES, canMove, redeal, removeCell, revive, rotateSlot, swapHold, type RunState } from './run'
import { effects } from './upgrades'

export type Tool = 'rotate' | 'redeal' | 'cell'
export const MAX_TOOLS = 3
export { MAX_REVIVES }

export const TOOL_NAME: Record<Tool, string> = { rotate: 'Xoay', redeal: 'Đổi', cell: 'Xóa ô' }

export const toolsLeft = (run: RunState): number => MAX_TOOLS - run.tools

/** A banked free redeal needs no question. */
export const hasFreeRedeal = (run: RunState): boolean => run.redeals > 0 && !run.over

/** True when tapping the tool should ask a question. */
export function canAsk(run: RunState, tool: Tool): boolean {
  if (run.over || run.charge) return false
  if (tool === 'redeal' && hasFreeRedeal(run)) return false
  return run.tools < MAX_TOOLS
}

/** Spend a banked free redeal. */
export function useFreeRedeal(run: RunState): boolean {
  if (!hasFreeRedeal(run)) return false
  run.redeals--
  redeal(run)
  return true
}

/**
 * Result of the tool question. Wrong: nothing changes (not even the use counter). Right: the use is spent and
 * the tool fires (Đổi) or waits for its target (Xoay, Xóa ô). Nạp nhanh makes one answer worth two.
 */
export function answerTool(run: RunState, tool: Tool, correct: boolean): boolean {
  if (!correct || !canAsk(run, tool)) return false
  const n = effects(run).charges
  run.tools++
  if (tool === 'redeal') {
    redeal(run)
    run.redeals += n - 1
  } else run.charge = { tool, n }
  return true
}

function spend(run: RunState): void {
  if (run.charge && --run.charge.n <= 0) run.charge = null
}

/** Xoay: rotate a tray piece with a waiting charge. */
export function useRotate(run: RunState, slot: number): boolean {
  if (run.charge?.tool !== 'rotate' || !rotateSlot(run, slot)) return false
  spend(run)
  return true
}

/** Xóa ô: empty a filled cell with a waiting charge. */
export function useCell(run: RunState, x: number, y: number): boolean {
  if (run.charge?.tool !== 'cell' || !removeCell(run, x, y)) return false
  spend(run)
  return true
}

/** Give up a waiting charge (the use stays spent). */
export const dropCharge = (run: RunState): void => void (run.charge = null)

/** Giữ chỗ: tap a tray piece to swap it with the hold slot. Needs the upgrade. */
export function holdSlot(run: RunState, slot: number): boolean {
  return effects(run).hold && !run.over && swapHold(run, slot)
}

/** Giữ chỗ: bring the held piece back, into an empty slot or in place of a piece that has no room. */
export function takeHold(run: RunState): boolean {
  if (!effects(run).hold || !run.hold || run.over) return false
  let at = run.tray.findIndex((p) => !p)
  if (at < 0) at = run.tray.findIndex((p) => p && !fitsAnywhere(run.board, p.cells))
  if (at < 0) at = 0
  return swapHold(run, at)
}

export const canRevive = (run: RunState): boolean => run.over && run.revives > 0

/**
 * Cứu bàn question result. Right: the densest 3×3 clears (plus 2 fullest rows with Cứu thêm), the chain stays.
 * Wrong or declined: the offer is gone for good, so the run is over.
 */
export function answerRevive(run: RunState, correct: boolean): { i: number; ink: number }[] | null {
  if (!canRevive(run)) return null
  if (!correct) {
    run.revives = 0
    return null
  }
  run.revives--
  const out = revive(run)
  const rows = effects(run).reviveRows
  if (rows) {
    const full = Array.from({ length: N }, (_, y) => ({ y, c: run.board.slice(y * N, y * N + N).filter(Boolean).length }))
      .filter((r) => r.c > 0)
      .sort((a, b) => b.c - a.c)
      .slice(0, rows)
    for (const { y } of full) {
      for (let x = 0; x < N; x++) {
        const i = y * N + x
        if (run.board[i]) out.push({ i, ink: run.board[i] })
        run.board[i] = 0
      }
    }
    run.over = !canMove(run)
  }
  return out
}

export const declineRevive = (run: RunState): void => void (run.revives = 0)
