import { describe, expect, it } from 'vitest'
import { bankWords, buildOrder, isAnswered, kindCounts, optionOrder, sectionCounts, sectionScores, selectItems, type Selection, baseId, orderItems, withRepeat, fitsItem } from './attempt'
import { parse } from './parse'
import type { ClozeItem, Kind } from './types'

const SRC = `# T

## A

--- mcq
Q1
+ a
- b
- c

--- note
Đoạn văn

--- mcq
Q2
+ a
- b

--- tf
Q3
+ s1
- s2

## B

--- short
Q4
= 5

--- cloze bank
X {{kì giữa}} và {{kì sau}}.
- kì nghỉ

--- mcq shuffle=no
Q6
+ a
- b
- c
`
const set = parse(SRC).set
const kinds = new Set<Kind>(['mcq', 'tf', 'short', 'cloze'])

describe('attempt', () => {
  it('keeps source order without shuffle and skips notes', () => {
    const ids = buildOrder(set, { shuffle: false, seed: 1, kinds })
    expect(ids.map((id) => set.items.find((i) => i.id === id)!.prompt)).toEqual(['Q1', 'Q2', 'Q3', 'Q4', 'X {{kì giữa}} và {{kì sau}}.', 'Q6'])
  })

  it('shuffles within sections, keeps note groups together, is deterministic', () => {
    for (let seed = 1; seed < 30; seed++) {
      const ids = buildOrder(set, { shuffle: true, seed, kinds })
      expect(ids).toEqual(buildOrder(set, { shuffle: true, seed, kinds }))
      const prompts = ids.map((id) => set.items.find((i) => i.id === id)!.prompt)
      expect(new Set(prompts.slice(0, 3))).toEqual(new Set(['Q1', 'Q2', 'Q3']))
      const q2 = prompts.indexOf('Q2')
      expect(prompts[q2 + 1]).toBe('Q3')
    }
  })

  it('filters by kind and by only', () => {
    expect(buildOrder(set, { shuffle: false, seed: 1, kinds: new Set<Kind>(['tf']) })).toHaveLength(1)
    const q4 = set.items.find((i) => i.prompt === 'Q4')!.id
    expect(buildOrder(set, { shuffle: true, seed: 3, kinds, only: [q4] })).toEqual([q4])
  })

  it('option order respects shuffle=no and is a permutation', () => {
    const fixed = set.items.find((i) => i.prompt === 'Q6')!
    expect(optionOrder(fixed, 9)).toEqual([0, 1, 2])
    const q1 = set.items.find((i) => i.prompt === 'Q1')!
    expect([...optionOrder(q1, 9)].sort()).toEqual([0, 1, 2])
    expect(optionOrder(q1, 9)).toEqual(optionOrder(q1, 9))
  })

  it('bank holds answers and distractors', () => {
    const cloze = set.items.find((i) => i.kind === 'cloze') as ClozeItem
    expect([...bankWords(cloze, 4)].sort()).toEqual(['kì giữa', 'kì nghỉ', 'kì sau'])
  })

  it('answered checks', () => {
    expect(isAnswered(undefined)).toBe(false)
    expect(isAnswered({ kind: 'mcq', picks: [] })).toBe(false)
    expect(isAnswered({ kind: 'tf', marks: [null, true] })).toBe(true)
    expect(isAnswered({ kind: 'short', text: '  ' })).toBe(false)
    expect(isAnswered({ kind: 'cloze', blanks: ['', 'x'] })).toBe(true)
  })

  it('section breakdown', () => {
    const ids = buildOrder(set, { shuffle: false, seed: 1, kinds })
    const scores = Object.fromEntries(ids.map((id) => [id, 1]))
    const rows = sectionScores(set, ids, scores)
    expect(rows.map((r) => [r.title, r.got, r.max])).toEqual([
      ['A', 3, 3],
      ['B', 3, 3],
    ])
  })
})

describe('selectItems', () => {
  const all: Selection = { kinds: [], sections: [], count: 0, seed: 1 }
  const ids = (o: Partial<Selection>) => selectItems(set, { ...all, ...o }, kinds)

  it('returns every askable item in set order by default', () => {
    expect(ids({})).toHaveLength(6)
  })
  it('filters by kind and by section', () => {
    expect(ids({ kinds: ['mcq'] })).toHaveLength(3)
    const b = set.sections[1].id
    expect(ids({ sections: [b] })).toHaveLength(3)
    expect(ids({ kinds: ['mcq'], sections: [b] })).toHaveLength(1)
  })
  it('picks a seeded subset of the filtered pool, keeping set order', () => {
    const a = ids({ count: 3, seed: 7 })
    expect(a).toHaveLength(3)
    expect(ids({ count: 3, seed: 7 })).toEqual(a)
    const order = ids({})
    expect(a).toEqual(order.filter((id) => a.includes(id)))
    expect(ids({ count: 99 })).toHaveLength(6)
  })
  it('counts kinds and sections', () => {
    expect(kindCounts(set, kinds).find((k) => k.kind === 'mcq')?.n).toBe(3)
    expect(sectionCounts(set, kinds).map((s) => s.n)).toEqual([3, 3])
  })
  it('keeps author option order when mixing is off', () => {
    const q = set.items.find((it) => it.kind === 'mcq')!
    expect(optionOrder(q, 5, false)).toEqual([0, 1, 2])
  })
})

describe('forgotten cards', () => {
  it('come back once at the end and leave again when remembered', () => {
    const once = withRepeat(['a', 'b'], 'a', true)
    expect(once).toEqual(['a', 'b', 'a~2'])
    expect(withRepeat(once, 'a', true)).toEqual(once)
    expect(withRepeat(once, 'a~2', true)).toEqual(once)
    expect(withRepeat(once, 'a', false)).toEqual(['a', 'b'])
    expect(baseId('a~2')).toBe('a')
  })
  it('the repeat is a copy under its own id', () => {
    const set = parse('# x\n\n--- flash\nF\n>>>\nB\n').set
    const id = set.items[0].id
    const items = orderItems(set, withRepeat([id], id, true))
    expect(items.map((i) => i.id)).toEqual([id, `${id}~2`])
    expect(items[1]).toMatchObject({ kind: 'flash', back: 'B' })
  })
})

describe('fitsItem (answers saved before the set was edited)', () => {
  const src = (order: string, groups: string) => `# t\n--- order\nXếp\n- a\n${order}\n--- group\nPhân loại\n[A]\n- x\n${groups}\n`
  const items = parse(src('- b', '[B]\n- y')).set.items
  const edited = parse(src('- b\n- c', '[B]\n- y\n[C]\n- z')).set.items

  it('keeps ids while the shape changes', () => {
    expect(edited.map((i) => i.id)).toEqual(items.map((i) => i.id))
  })

  it('drops answers whose shape no longer matches', () => {
    const order = { kind: 'order', sequence: [1, 0] } as const
    const group = { kind: 'group', placements: [[0], [1]] } as const
    const a = { kind: 'order' as const, sequence: [...order.sequence] }
    const b = { kind: 'group' as const, placements: group.placements.map((r) => [...r]) }
    expect(fitsItem(items[0], a)).toBe(true)
    expect(fitsItem(items[1], b)).toBe(true)
    expect(fitsItem(edited[0], a)).toBe(false)
    expect(fitsItem(edited[1], b)).toBe(false)
    expect(fitsItem(items[0], b)).toBe(false)
    expect(fitsItem(items[0], { kind: 'order', sequence: [5, 0] })).toBe(false)
  })
})
