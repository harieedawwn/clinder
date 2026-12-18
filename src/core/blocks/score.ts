// Score and chain (docs/spec/games.md §3.1).
export const CELL_POINTS = 10

/** Line bonus for N lines cleared in one move: 80·N + 50·N². */
export const lineBonus = (n: number) => (n > 0 ? 80 * n + 50 * n * n : 0)

export interface Chain {
  /** Clears in the current chain (0 = no chain). */
  level: number
  /** Placements since the last clear. */
  since: number
  /** Longest chain this run. */
  best: number
}

export const newChain = (): Chain => ({ level: 0, since: 0, best: 0 })

/** ×1 → ×1,5 → ×2 … max ×5. */
export const multiplier = (level: number) => Math.min(5, 1 + 0.5 * level)

/**
 * Advance the chain for one placement. Returns the multiplier applied to this move's line bonus.
 * A clear within every `window` (3) consecutive placements keeps the chain; that many without one reset it.
 * `start` is the level a fresh chain begins at (upgrade Khởi chuỗi).
 */
export function stepChain(c: Chain, cleared: number, window = 3, start = 0): number {
  if (cleared > 0) {
    if (c.level === 0) c.level = start
    const mult = multiplier(c.level)
    c.level++
    c.since = 0
    c.best = Math.max(c.best, c.level)
    return mult
  }
  c.since++
  if (c.since >= window) c.level = 0
  return 1
}

export const STAGES = [500, 1400, 3000, 5500, 9000]

/** Stage index reached for a score: 0 = before the first threshold, 5 = all done. */
export function stageOf(score: number): number {
  let s = 0
  while (s < STAGES.length && score >= STAGES[s]) s++
  return s
}
