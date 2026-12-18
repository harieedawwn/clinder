import { describe, expect, it } from 'vitest'
import { challengeCounts, halve, withoutTwoWrong, itemScores, missedIds, Picker, pickOrder, timedItems } from './challenge'
import { applyCard, CARD_ODDS, drawCard, startState } from './challengeCards'
import { ladderFor, ladderScore, stepPoints } from './challengeLadder'
import { finalPoints, rate, speedPoints, warmupStep } from './challengeStages'
import { mulberry32 } from './shuffle'
import { parse } from './parse'

const mcq = (n: number) => `--- mcq\nCâu ${n}?\n- sai\n+ đúng\n- sai nữa\n`
const SET = parse(`# Bộ\n\n${Array.from({ length: 12 }, (_, i) => mcq(i)).join('\n')}\n--- tf\nTF\n+ a\n- b\n\n--- match\nNối\na :: b\nc :: d\n\n--- flash\nF\n\nback\n`).set

describe('counts and kinds', () => {
  it('only drawable kinds count; match and flash never', () => {
    const c = challengeCounts(SET)
    expect(c.wide).toBe(13)
    expect(c.timed).toBe(13)
    expect(c.ladder && c.stages && c.cards).toBe(true)
  })
  it('multi-answer mcq is not one-tap', () => {
    const s = parse('# x\n\n--- mcq\nQ?\n+ a\n+ b\n- c\n').set
    expect(timedItems(s)).toHaveLength(0)
  })
})

describe('hint halving', () => {
  it('halves, rounding down, only when hinted', () => {
    expect(halve(100, true)).toBe(50)
    expect(halve(25, true)).toBe(12)
    expect(halve(100, false)).toBe(100)
  })
})

describe('picker', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f']
  it('puts unseen first, then wrong, then right', () => {
    const o = pickOrder(ids, { a: 1, b: 0, c: 0.5, d: 1 }, 7)
    expect(new Set(o.slice(0, 2))).toEqual(new Set(['e', 'f']))
    expect(new Set(o.slice(2, 4))).toEqual(new Set(['b', 'c']))
    expect(new Set(o.slice(4))).toEqual(new Set(['a', 'd']))
  })
  it('cycles misses first once exhausted and never repeats back to back', () => {
    const items = ids.map((id) => ({ id }))
    const p = new Picker(items, {}, 3)
    const seen: string[] = []
    for (let i = 0; i < 6; i++) seen.push(p.next()!.id)
    expect(new Set(seen).size).toBe(6)
    p.miss('c')
    const again = p.next()!
    expect(again.id).toBe(seen[5] === 'c' ? again.id : 'c')
    const more = Array.from({ length: 20 }, () => p.next()!.id)
    more.forEach((id, i) => i && expect(id).not.toBe(more[i - 1]))
  })
  it('prefers previously wrong items when asked and honours a filter', () => {
    const items = ids.map((id) => ({ id }))
    const p = new Picker(items, { a: 1, b: 0, c: 1, d: 1, e: 1, f: 1 }, 5)
    expect(p.next({ prefer: 'wrong' })!.id).toBe('b')
    expect(p.next({ pred: (t) => t.id === 'f' })!.id).toBe('f')
    expect(p.next({ pred: () => false })).toBeDefined()
  })
})

describe('ladder', () => {
  it('12 steps with safe points after 4 and 8', () => {
    const l = ladderFor(12)!
    expect(l.points).toHaveLength(12)
    expect(stepPoints(l, 12)).toBe(5000)
    expect(ladderScore(l, 0)).toBe(0)
    expect(ladderScore(l, 3)).toBe(0)
    expect(ladderScore(l, 4)).toBe(500)
    expect(ladderScore(l, 7)).toBe(500)
    expect(ladderScore(l, 8)).toBe(1800)
    expect(ladderScore(l, 11)).toBe(1800)
    expect(ladderScore(l, 12)).toBe(5000)
  })
  it('10 steps with safe points after 3 and 7; fewer than 10 items: none', () => {
    const l = ladderFor(11)!
    expect(l.points).toHaveLength(10)
    expect(ladderScore(l, 2)).toBe(0)
    expect(ladderScore(l, 3)).toBe(300)
    expect(ladderScore(l, 6)).toBe(300)
    expect(ladderScore(l, 7)).toBe(1800)
    expect(ladderScore(l, 10)).toBe(5000)
    expect(ladderFor(9)).toBeNull()
  })
})

describe('Ba chặng', () => {
  it('warm-up streak bonus +5 per step, capped at +30', () => {
    let st = 0
    const got: number[] = []
    for (let i = 0; i < 9; i++) {
      const r = warmupStep(st, true)
      got.push(r.points)
      st = r.streak
    }
    expect(got).toEqual([10, 15, 20, 25, 30, 35, 40, 40, 40])
    expect(warmupStep(5, false)).toEqual({ points: 0, streak: 0 })
  })
  it('speed: 20 + 2 per remaining second', () => {
    expect(speedPoints(true, 15000)).toBe(50)
    expect(speedPoints(true, 4500)).toBe(28)
    expect(speedPoints(false, 9000)).toBe(0)
  })
  it('final stake and Cược đôi', () => {
    expect(finalPoints(20, true, false)).toBe(20)
    expect(finalPoints(20, false, false)).toBe(0)
    expect(finalPoints(30, true, true)).toBe(60)
    expect(finalPoints(30, false, true)).toBe(-15)
  })
  it('ratings', () => {
    expect(rate(560)).toBe('Tốt')
    expect(rate(280)).toBe('Khá')
    expect(rate(100)).toBe('Đạt')
  })
})

describe('Rút thẻ', () => {
  it('odds sum to 100 and points are 55%', () => {
    expect(CARD_ODDS.reduce((s, [, w]) => s + w, 0)).toBe(100)
    expect(CARD_ODDS.filter(([k]) => k[0] === 'p').reduce((s, [, w]) => s + w, 0)).toBe(55)
  })
  it('draw frequencies follow the odds', () => {
    const rnd = mulberry32(42)
    const n = 20000
    const c: Record<string, number> = {}
    for (let i = 0; i < n; i++) {
      const k = drawCard(rnd)
      c[k] = (c[k] ?? 0) + 1
    }
    for (const [k, w] of CARD_ODDS) expect(Math.abs((c[k] ?? 0) / n - w / 100)).toBeLessThan(0.03)
  })
  it('points, ×1,5, hint halving', () => {
    let s = applyCard(startState(), 'p200').state
    expect(s.score).toBe(200)
    s = applyCard(s, 'x15').state
    expect(s.score).toBe(300)
    expect(applyCard(startState(), 'p100', true).delta).toBe(50)
  })
  it('Khiên blocks a Thẻ xui once', () => {
    let s = { score: 1000, shield: false, double: false }
    s = applyCard(s, 'shield').state
    const r = applyCard(s, 'curse')
    expect(r.blocked).toBe(true)
    expect(r.state).toEqual({ score: 1000, shield: false, double: false })
    expect(applyCard(r.state, 'curse').state.score).toBe(850)
  })
  it('Nhân đôi doubles the next good card and is spent by any card', () => {
    let s = applyCard(startState(), 'double').state
    expect(applyCard(s, 'p100').delta).toBe(200)
    s = { score: 200, shield: false, double: true }
    expect(applyCard(s, 'x15').delta).toBe(200)
    const curse = applyCard(s, 'curse')
    expect(curse.delta).toBe(-30)
    expect(curse.state.double).toBe(false)
    expect(applyCard(s, 'shield').state).toEqual({ score: 200, shield: true, double: false })
  })
})

describe('scores', () => {
  it('mean per item; missed ids unique', () => {
    const a = [{ itemId: 'x', ok: true }, { itemId: 'x', ok: false }, { itemId: 'y', ok: false }, { itemId: 'y', ok: false }]
    expect(itemScores(a)).toEqual({ x: 0.5, y: 0 })
    expect(missedIds(a)).toEqual(['x', 'y'])
  })
})

describe('Bỏ hai', () => {
  it('removes exactly two wrong options and keeps the right one', () => {
    const it = parse('# x\n\n--- mcq\nQ?\n- a\n- b\n+ c\n- d\n').set.items[0]
    if (it.kind !== 'mcq') throw new Error('kind')
    const r = withoutTwoWrong(it, 9)!
    expect(r.options).toHaveLength(2)
    expect(r.options.filter((o) => o.correct)).toHaveLength(1)
  })
  it('needs at least three wrong options', () => {
    const it = parse('# x\n\n--- mcq\nQ?\n- a\n- b\n+ c\n').set.items[0]
    if (it.kind !== 'mcq') throw new Error('kind')
    expect(withoutTwoWrong(it, 9)).toBeNull()
  })
})
