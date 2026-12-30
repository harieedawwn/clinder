import { describe, expect, it } from 'vitest'
import { FRAME, Governor, LADDER, Pace } from './quality'

const drawn = (hz: number, seconds = 5) => {
  const p = new Pace()
  const at: number[] = []
  for (let k = 1; k <= hz * seconds; k++) {
    // a little timer noise, as browsers report it
    const now = (k * 1000) / hz + ((k * 7) % 5) * 0.08
    if (p.take(now)) at.push(now)
  }
  const gaps = at.slice(1).map((t, k) => t - at[k])
  return { p, rate: at.length / seconds, worst: Math.max(...gaps) }
}

describe('pace', () => {
  for (const hz of [60, 90, 120, 144, 165]) it(`draws about 60 a second at ${hz} Hz, none of them late`, () => {
    const { p, rate, worst } = drawn(hz)
    expect(rate).toBeGreaterThan(57)
    expect(rate).toBeLessThan(63)
    expect(worst).toBeLessThan(p.allowed)
    expect(Math.abs(p.refresh - 1000 / hz)).toBeLessThan(0.6)
  })
  it('never skips on a slow screen', () => expect(drawn(30).rate).toBeCloseTo(30, 0))
})

describe('governor', () => {
  /** `windows` lots of 60 frames, each `gap` ms long. */
  const feed = (g: Governor, gap: number, windows: number) => {
    for (let k = 0; k < windows * 60; k++) g.frame(gap, FRAME + 3)
    return g.level
  }
  it('walks down the ladder while frames are late and stops at the floor', () => {
    const g = new Governor()
    expect(feed(g, 33, 1)).toBe(1)
    expect(feed(g, 33, 30)).toBe(LADDER.length - 1)
    expect(LADDER[g.level].scale).toBe(0.85)
  })
  it('climbs back after three calm seconds, and waits longer when that did not hold', () => {
    const g = new Governor(3)
    expect(feed(g, 17, 2)).toBe(3)
    expect(feed(g, 17, 1)).toBe(2)
    expect(feed(g, 33, 1)).toBe(3)
    expect(feed(g, 17, 5)).toBe(3)
    expect(feed(g, 17, 1)).toBe(2)
  })
  it('ignores a few long frames and pauses', () => {
    const g = new Governor()
    for (let k = 0; k < 600; k++) g.frame(k % 40 === 0 ? 60 : k % 97 === 0 ? 900 : FRAME, FRAME + 3)
    expect(g.level).toBe(0)
  })
  it('gives up pixels last', () => {
    for (let k = 1; k < LADDER.length; k++) if (LADDER[k].scale < LADDER[k - 1].scale) expect(LADDER[k].extras).toBe(false)
  })
})
