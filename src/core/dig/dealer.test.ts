import { describe, expect, it } from 'vitest'
import { breaksStreak, deal, MAX_STREAK, placeableAll, sizeWeights, temper, type DealContext, type DealState } from './dealer'
import { SHAPE_BY_ID } from './pieces'
import { lineMap, occupancy } from './pit'
import { makeRng, next } from './rng'
import { area, type World } from './terrain'
import { carve, rockWorld } from './testkit'

const context = (world: World, struggling = false): DealContext => ({ occ: occupancy(world), w: world.w, lines: lineMap(world), area: area(world), struggling })
const state = (seed: number): DealState => ({ rng: makeRng(seed), bags: {}, recent: [] })
const shapes = (ids: string[]) => ids.map((id) => SHAPE_BY_ID.get(id)!)
const pit = (n: number) => carve(rockWorld(), 2, 2, Array.from({ length: n }, () => '#'.repeat(n)))

describe('dealer', () => {
  it('starts with 1 and 2 cells; big pieces arrive with area', () => {
    expect(sizeWeights(4).slice(2)).toEqual([0, 0, 0])
    const big = (a: number) => {
      const w = sizeWeights(a)
      return (w[2] + w[3] + w[4]) / w.reduce((x, y) => x + y)
    }
    const shares = [4, 10, 20, 40, 100].map(big)
    expect(shares).toEqual([...shares].sort((a, b) => a - b))
  })

  it('always deals a tray that can be placed whole when one exists, even on crowded boards', () => {
    const rnd = makeRng(99)
    let checked = 0
    for (let n = 0; n < 600; n++) {
      const world = pit(3 + (n % 6))
      for (let i = 0; i < world.kind.length; i++) if (!world.kind[i] && next(rnd) < 0.55) world.ink[i] = 1
      const ctx = context(world, n % 2 === 0)
      // some full tray exists if three single cells can be placed
      const possible = placeableAll(ctx.occ, ctx.w, ctx.lines, shapes(['I1-0', 'I1-0', 'I1-0']), { n: 50_000 })
      if (!possible) continue
      checked++
      const tray = deal(state(n), ctx)
      expect(tray).toHaveLength(3)
      expect(placeableAll(ctx.occ, ctx.w, ctx.lines, shapes(tray.map((p) => p.id)), { n: 50_000 }), `board ${n}`).toBe(true)
    }
    expect(checked).toBeGreaterThan(300)
  })

  it('never repeats one shape more than three times in a row', () => {
    for (let seed = 0; seed < 100; seed++) {
      const s = state(seed)
      const ctx = context(pit(2 + (seed % 7)))
      const all: string[] = []
      for (let n = 0; n < 60; n++) all.push(...deal(s, ctx).map((p) => p.id))
      let streak = 1
      for (let i = 1; i < all.length; i++) {
        streak = all[i] === all[i - 1] ? streak + 1 : 1
        expect(streak, `seed ${seed} at ${i}`).toBeLessThanOrEqual(MAX_STREAK)
      }
    }
    expect(breaksStreak(['a', 'a', 'a'], 'a')).toBe(true)
    expect(breaksStreak(['b', 'a', 'a'], 'a')).toBe(false)
  })

  it('leans small when crowded or struggling, and is sometimes tight', () => {
    const open = context(pit(8))
    expect(temper(open, 0.5)).toBe('normal')
    expect(temper(open, 0.05)).toBe('tricky')
    expect(temper(context(pit(8), true), 0.05)).toBe('help')
    const crowded = pit(8)
    for (let i = 0; i < crowded.kind.length; i++) if (!crowded.kind[i] && i % 5) crowded.ink[i] = 1
    expect(temper(context(crowded), 0.5)).toBe('help')
    const cells = (struggling: boolean) => {
      const s = state(5)
      let n = 0
      for (let k = 0; k < 200; k++) n += deal(s, context(pit(8), struggling)).reduce((a, p) => a + SHAPE_BY_ID.get(p.id)!.size, 0)
      return n
    }
    expect(cells(true)).toBeLessThan(cells(false) * 0.85)
  })

  it('is reproducible from the seed and gives three different inks', () => {
    const a = deal(state(42), context(pit(6)))
    expect(deal(state(42), context(pit(6)))).toEqual(a)
    expect(new Set(a.map((p) => p.ink)).size).toBe(3)
  })

  it('still hands out something when the board is completely full', () => {
    const world = pit(3)
    for (let i = 0; i < world.kind.length; i++) if (!world.kind[i]) world.ink[i] = 1
    expect(deal(state(1), context(world))).toHaveLength(3)
  })
})
