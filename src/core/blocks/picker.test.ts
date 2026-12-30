import { describe, expect, it } from 'vitest'
import { Picker, pickOrder } from './picker'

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
