import { describe, expect, it } from 'vitest'
import { isComplete, masteredCount, masteryTarget, newLearn, pickItem, poolIds, reconcile, recordAnswer, type LearnState } from './learn'
import { makeRng } from './rng'
import { parse } from '../parse'
import { IDS } from './testkit'

const ids = (n: number) => Array.from({ length: n }, (_, i) => `q${i + 1}`)

function ask(state: LearnState, rng: ReturnType<typeof makeRng>, right: (id: string) => boolean, hinted = false): string {
  const id = pickItem(state, rng)
  recordAnswer(state, rng, id, right(id), hinted)
  return id
}

describe('pool', () => {
  it('takes one-shot kinds and leaves out note-bound, matching and card items', () => {
    const text = ['# Bộ', '--- note', 'Đoạn văn', '--- mcq', 'Câu theo đoạn?', '+ a', '- b', '## Phần 2', '--- mcq', 'Câu rời?', '+ a', '- b', '--- flash', 'Trước', '===', 'Sau'].join('\n')
    const set = parse(text).set
    const pool = poolIds(set)
    for (const id of pool) {
      const item = set.items.find((i) => i.id === id)!
      expect(['mcq', 'tf', 'short', 'cloze', 'order']).toContain(item.kind)
      expect(item.noteId).toBeUndefined()
    }
    expect(pool).toHaveLength(1)
  })
})

describe('smart order', () => {
  it('brings a wrong item back after 2–4 other questions', () => {
    for (let seed = 0; seed < 200; seed++) {
      const state = newLearn(ids(20))
      const rng = makeRng(seed)
      const bad = pickItem(state, rng)
      recordAnswer(state, rng, bad, false, false)
      const seen: string[] = []
      while (seen.at(-1) !== bad && seen.length < 60) seen.push(ask(state, rng, () => true))
      const others = seen.length - 1
      expect(others).toBeGreaterThanOrEqual(2)
      expect(others).toBeLessThanOrEqual(4)
    }
  })

  it('asks items answered wrong at least twice as often as mastered ones', () => {
    for (let seed = 0; seed < 50; seed++) {
      const state = newLearn(ids(20))
      const rng = makeRng(seed)
      const weak = new Set(ids(5))
      const counts: Record<string, number> = {}
      for (let t = 0; t < 600; t++) {
        const id = ask(state, rng, (x) => !weak.has(x))
        counts[id] = (counts[id] ?? 0) + 1
      }
      const mean = (list: string[]) => list.reduce((n, id) => n + (counts[id] ?? 0), 0) / list.length
      const mastered = ids(20).filter((id) => state.mem[id].mastered)
      expect(mastered.length).toBe(15)
      expect(mean([...weak])).toBeGreaterThanOrEqual(2 * mean(mastered))
      // mastered items still show up now and then
      expect(mean(mastered)).toBeGreaterThan(0)
    }
  })

  it('keeps moving through the set while many items are failing', () => {
    const state = newLearn(ids(30))
    const rng = makeRng(4)
    const weak = new Set(ids(12))
    for (let t = 0; t < 200; t++) ask(state, rng, (x) => !weak.has(x))
    expect(ids(30).filter((id) => !weak.has(id) && state.mem[id].mastered)).toHaveLength(18)
  })

  it('never repeats a question straight away and reaches every item', () => {
    const state = newLearn(ids(40))
    const rng = makeRng(3)
    let last = ''
    const seen = new Set<string>()
    for (let t = 0; t < 400; t++) {
      const id = ask(state, rng, () => t % 3 > 0)
      expect(id).not.toBe(last)
      last = id
      seen.add(id)
    }
    expect(seen.size).toBe(40)
  })
})

describe('other orders', () => {
  it('Theo thứ tự cycles the set; Ngẫu nhiên covers it once per round', () => {
    const rng = makeRng(1)
    const seq = newLearn(ids(7), 'seq')
    expect(Array.from({ length: 9 }, () => ask(seq, rng, () => false))).toEqual([...ids(7), 'q1', 'q2'])
    const random = newLearn(ids(7), 'random')
    const round = Array.from({ length: 7 }, () => ask(random, rng, () => true))
    expect([...round].sort()).toEqual([...ids(7)].sort())
  })
})

describe('mastery and phá đảo', () => {
  it('needs two right answers with three other questions between, and the last one right', () => {
    const state = newLearn(IDS)
    const rng = makeRng(1)
    const answer = (id: string, right = true, hinted = false) => recordAnswer(state, rng, id, right, hinted)
    answer('q1')
    answer('q2')
    answer('q3')
    answer('q1') // only two between
    expect(state.mem.q1.mastered).toBe(false)
    answer('q4')
    answer('q1') // turns since the first right answer: enough
    expect(state.mem.q1.mastered).toBe(true)
    answer('q1', false)
    expect(state.mem.q1.mastered).toBe(false)
    expect(state.mem.q1.box).toBe(0)
  })

  it('a hinted right answer raises nothing', () => {
    const state = newLearn(IDS)
    const rng = makeRng(1)
    for (let i = 0; i < 6; i++) {
      recordAnswer(state, rng, 'q1', true, true)
      for (const other of ['q2', 'q3', 'q4']) recordAnswer(state, rng, other, true, false)
    }
    expect(state.mem.q1).toMatchObject({ box: 0, mastered: false, wrong: 0 })
  })

  it('phá đảo at 90% of the set, or all of a set under ten', () => {
    expect([6, 9, 10, 11, 20, 45].map(masteryTarget)).toEqual([6, 9, 9, 10, 18, 41])
    const state = newLearn(ids(10))
    for (const id of ids(8)) state.mem[id].mastered = true
    expect(isComplete(state)).toBe(false)
    state.mem.q9.mastered = true
    expect(masteredCount(state)).toBe(9)
    expect(isComplete(state)).toBe(true)
  })

  it('a learner who knows everything reaches phá đảo in about two rounds', () => {
    const state = newLearn(ids(30))
    const rng = makeRng(9)
    let n = 0
    while (!isComplete(state) && n < 500) {
      ask(state, rng, () => true)
      n++
    }
    expect(n).toBeLessThan(110)
  })
})

describe('reconcile', () => {
  it('drops removed items and adds new ones', () => {
    const state = newLearn(ids(8))
    state.mem.q2.wrong = 3
    reconcile(state, ['q2', 'q9', 'q3', 'q4', 'q5', 'q6'])
    expect(state.ids).toEqual(['q2', 'q9', 'q3', 'q4', 'q5', 'q6'])
    expect(state.mem.q2.wrong).toBe(3)
    expect(state.mem.q9.seen).toBe(0)
    expect(state.mem.q1).toBeUndefined()
  })
})
