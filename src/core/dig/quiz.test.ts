import { describe, expect, it } from 'vitest'
import { BOMBS } from './bombs'
import { COINS, PRICE } from './config'
import { masteryTarget } from './learn'
import { arm, explode, place, previewBomb, previewPlace } from './run'
import { answer, canBurst, offerTier, startBurst } from './quiz'
import { emptyRecords, parseRecords, updateRecords } from './records'
import { buy, choose, price, reroll, skipOffer } from './shop'
import { area, DIRT, STONE } from './terrain'
import type { DigEvent, RunState } from './types'
import { at, give, IDS, only, PIT, testRun } from './testkit'

describe('question burst and offers', () => {
  it('asks one question per charge and offers one bomb per right answer', () => {
    const run = testRun(PIT)
    expect(canBurst(run)).toBe(false)
    run.charges = 3
    let ev: DigEvent[] | null = startBurst(run)
    expect(only(ev, 'asked')[0]).toMatchObject({ left: 3, mode: 'burst' })
    expect(place(run, 0, 10, 10)).toBeNull() // the board waits
    const seen = [run.ask!.item]
    answer(run, 1)
    seen.push(run.ask!.item)
    answer(run, 0.5) // partial credit is wrong, and only costs its charge
    seen.push(run.ask!.item)
    ev = answer(run, 1)
    expect(new Set(seen).size).toBe(3)
    expect(run.charges).toBe(0)
    expect(run.picks).toBe(2)
    expect(only(ev, 'offer')[0].tier).toBe(2)
    expect(run.offer!.choices).toHaveLength(3)
    expect(new Set(run.offer!.choices).size).toBe(3)
    expect(run.offer!.choices.every((c) => BOMBS[c].tier === 2)).toBe(true)

    expect(reroll(run)).toBeNull()
    run.rerolls = 1
    const before = run.offer!.choices.slice()
    reroll(run)
    expect(run.rerolls).toBe(0)
    expect(run.offer!.choices).not.toEqual(before)

    choose(run, 0)
    expect(run.inv).toHaveLength(1)
    expect(run.picks).toBe(1)
    skipOffer(run)
    expect(run.offer).toBeNull()
    expect(run.coins).toBe(COINS.skip)
  })

  it('tier grows with correct answers and pit size, capped at 5', () => {
    const small = testRun(PIT)
    expect([1, 2, 4].map((c) => offerTier(small, c))).toEqual([1, 2, 4])
    const medium = testRun(Array.from({ length: 8 }, () => '########'), STONE, 5, 5)
    expect([1, 4].map((c) => offerTier(medium, c))).toEqual([2, 5])
    const big = testRun(Array.from({ length: 13 }, () => '#############'), STONE, 5, 5)
    expect([1, 4].map((c) => offerTier(big, c))).toEqual([3, 5])
  })

  it('tier 5 has two bombs, so the third comes from tier 4; Nhân bản only after a bomb was used', () => {
    const run = testRun(Array.from({ length: 10 }, () => '##########'), STONE, 5, 5)
    run.charges = 4
    startBurst(run)
    for (let i = 0; i < 4; i++) answer(run, 1)
    expect(run.offer!.choices.map((c) => BOMBS[c].tier).sort()).toEqual([4, 5, 5])
    for (let i = 0; i < 300; i++) {
      run.rerolls = 1
      reroll(run)
      expect(run.offer!.choices).not.toContain('nhanban')
    }
  })

  it('a full inventory needs a bomb to replace', () => {
    const run = testRun(PIT)
    run.charges = 1
    startBurst(run)
    answer(run, 1)
    run.inv = ['phao', 'phao', 'phao']
    expect(choose(run, 0)).toBeNull()
    expect(choose(run, 0, 9)).toBeNull()
    const pick = run.offer!.choices[0]
    expect(choose(run, 0, 1)).toBeTruthy()
    expect(run.inv).toEqual(['phao', pick, 'phao'])
  })

  it('reports phá đảo once, when the last needed question is mastered', () => {
    const run = testRun(PIT)
    const events: DigEvent[] = []
    for (let i = 0; i < 80; i++) {
      run.charges = 1
      startBurst(run)
      events.push(...answer(run, 1)!)
      skipOffer(run)
    }
    expect(only(events, 'phaDao')).toEqual([{ e: 'phaDao', mastered: masteryTarget(IDS.length), total: IDS.length }])
    expect(run.won).toBe(true)
    expect(run.status).toBe('playing')
  })

  it('streaks of right answers pay coins', () => {
    const run = testRun(PIT)
    run.charges = 4
    startBurst(run)
    for (let i = 0; i < 4; i++) answer(run, 1)
    expect(run.coins).toBe(3 + 4)
    expect(run.stats.bestStreak).toBe(4)
  })
})

describe('stuck and rescue', () => {
  const CHECKER = ['#x#x', 'x#x#', '#x#x', 'x#x#']
  // no two free cells touch, so only single cells fit
  const stuck = () => {
    const run = testRun(CHECKER)
    give(run, 'I2-0', 'I2-1', 'I1-0')
    const ev = place(run, 2, 10, 10)
    return { run, ev }
  }

  it('asks up to three questions; one right answer gives a free tier-1 bomb', () => {
    const { run, ev } = stuck()
    expect(only(ev, 'stuck')).toHaveLength(1)
    expect(run.ask).toMatchObject({ mode: 'rescue', left: 3 })
    answer(run, 0)
    expect(run.status).toBe('playing')
    const won = answer(run, 1)
    expect(only(won, 'rescued')[0].type).toBe('tron')
    expect(run.inv).toEqual(['tron'])
    arm(run, 0, at(11, 11))
    explode(run)
    expect(run.status).toBe('playing')
    expect(run.ask).toBeNull()
    expect(previewPlaceAnywhere(run)).toBe(true)
  })

  it('three wrong answers end the run', () => {
    const { run } = stuck()
    answer(run, 0)
    answer(run, 0)
    const ev = answer(run, 0)
    expect(only(ev, 'over')).toHaveLength(1)
    expect(run.status).toBe('over')
    expect(place(run, 0, 10, 10)).toBeNull()
    expect(startBurst(run)).toBeNull()
  })

  it('is not stuck while a bomb or a charge remains; the burst comes before the rescue', () => {
    const run = testRun(CHECKER)
    give(run, 'I2-0', 'I2-1', 'I1-0')
    run.charges = 1
    expect(only(place(run, 2, 10, 10), 'stuck')).toHaveLength(0)
    startBurst(run)
    const ev = answer(run, 0)
    expect(only(ev, 'stuck')).toHaveLength(1)
  })
})

function previewPlaceAnywhere(run: RunState): boolean {
  for (let slot = 0; slot < 3; slot++) for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (previewPlace(run, slot, x, y)) return true
  return false
}

describe('Xưởng', () => {
  it('sells levels, slots, rerolls and stronger charges at rising prices', () => {
    const run = testRun(PIT)
    expect(buy(run, 'reroll')).toBeNull()
    run.coins = 1000
    expect(price(run, 'level', 'tron')).toBe(PRICE.level[0])
    expect(price(run, 'level', 'hatnhan')).toBe(5 * PRICE.level[0])
    buy(run, 'level', 'tron')
    expect(price(run, 'level', 'tron')).toBe(PRICE.level[1])
    buy(run, 'level', 'tron')
    expect(price(run, 'level', 'tron')).toBeNull()
    expect(buy(run, 'level', 'tron')).toBeNull()
    for (let i = 0; i < 3; i++) expect(buy(run, 'slot')).toBeTruthy()
    expect(run.slots).toBe(6)
    expect(buy(run, 'slot')).toBeNull()
    for (let i = 0; i < 3; i++) buy(run, 'boost')
    expect(run.boost).toBe(3)
    buy(run, 'reroll')
    expect(run.rerolls).toBe(1)
    const spent = PRICE.level[0] + PRICE.level[1] + PRICE.slot.reduce((a: number, b) => a + b, 0) + PRICE.boost.reduce((a: number, b) => a + b, 0) + PRICE.reroll
    expect(run.coins).toBe(1000 - spent)
    run.inv = ['tron']
    expect(previewBomb(run, 0, at(11, 11))!.hits.size).toBeGreaterThan(9) // level 3 is bigger
  })
})

describe('records and Sổ bom', () => {
  it('collect discoveries, best blasts and bests', () => {
    const run = testRun(PIT, DIRT)
    run.charges = 1
    startBurst(run)
    let records = updateRecords(emptyRecords(), run, answer(run, 1)!)
    records = updateRecords(records, run, choose(run, 0)!)
    const id = run.inv[0]
    expect(records.bombs[id]).toEqual({ uses: 0, best: 0 })
    arm(run, 0, at(10, 10), 1)
    if (run.armed.length) records = updateRecords(records, run, explode(run)!)
    expect(records.bombs[id]!.uses).toBe(1)
    expect(records.bombs[id]!.best).toBeGreaterThan(0)
    expect(records.biggestPit).toBe(area(run.world))
    run.playMs = 5000
    records = updateRecords(records, run, [{ e: 'phaDao', mastered: 12, total: 12 }])
    expect(records.fastestMs).toBe(5000)
    expect(parseRecords(JSON.stringify(records))).toEqual(records)
    expect(parseRecords('{oops')).toEqual(emptyRecords())
    expect(parseRecords('{"v":1,"bestScore":"x","bombs":{"nope":{}}}')).toEqual(emptyRecords())
  })
})
