// Soak, seeds 1–100 (two files so vitest runs them side by side).
import { describe, expect, it } from 'vitest'
import { MAX_STREAK } from './dealer'
import { RUNS, soak } from './soakkit'

describe('soak A', () => {
  it('a careful player almost never loses, and can finish', { timeout: 120_000 }, () => {
    const r = soak('careful', 1)
    expect(r.lost / RUNS).toBeLessThan(0.02)
    expect(r.won / RUNS).toBeGreaterThan(0.8)
    expect(r.worstStreak).toBeLessThanOrEqual(MAX_STREAK)
  })

  it('a random clicker loses often', { timeout: 120_000 }, () => {
    const r = soak('random', 1)
    expect(r.lost / RUNS).toBeGreaterThan(0.3)
    expect(r.worstStreak).toBeLessThanOrEqual(MAX_STREAK)
  })
})
