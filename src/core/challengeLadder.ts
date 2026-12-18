// Leo thang (docs/spec/games.md §2): prize ladder with safe points.

export interface Ladder {
  points: readonly number[]
  /** 1-based steps that bank the prize when cleared. */
  safe: readonly number[]
}

const L12: Ladder = { points: [100, 200, 300, 500, 700, 1000, 1400, 1800, 2400, 3000, 4000, 5000], safe: [4, 8] }
const L10: Ladder = { points: [100, 200, 300, 500, 800, 1200, 1800, 2600, 3600, 5000], safe: [3, 7] }

/** 12 steps from 12 items, 10 steps from 10–11, otherwise no game. */
export function ladderFor(items: number): Ladder | null {
  return items >= 12 ? L12 : items >= 10 ? L10 : null
}

/** Score when the run ends after clearing `cleared` steps (a wrong answer on step cleared+1, or all steps won). */
export function ladderScore(l: Ladder, cleared: number): number {
  if (cleared >= l.points.length) return l.points[l.points.length - 1]
  const s = [...l.safe].reverse().find((n) => n <= cleared)
  return s ? l.points[s - 1] : 0
}

/** Prize shown for step `n` (1-based). */
export const stepPoints = (l: Ladder, n: number): number => l.points[n - 1] ?? 0
