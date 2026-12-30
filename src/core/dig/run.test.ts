import { describe, expect, it } from 'vitest'
import { chargeCap, COINS, MAX_CHARGES, MIN_ITEMS } from './config'
import { arm, explode, newRun, place, previewBomb, previewPlace } from './run'
import { area, CORE, DIRT, ICE, METAL, ORE, setCell, STONE } from './terrain'
import { at, give, IDS, only, PIT, testRun } from './testkit'

describe('new run', () => {
  it('needs enough questions', () => {
    expect(newRun(IDS.slice(0, MIN_ITEMS - 1), 1)).toBeNull()
    const run = newRun(IDS.slice(0, MIN_ITEMS), 1)!
    expect(area(run.world)).toBe(4)
    expect(run.tray.every((p) => p && /^I[12]-/.test(p.id))).toBe(true)
    expect(newRun(IDS, 5)).toEqual(newRun(IDS, 5))
  })
})

describe('placing and lines', () => {
  it('a full line clears, pays coins and energy, and builds a combo', () => {
    const run = testRun(PIT)
    give(run, 'I2-0', 'I2-0', 'I1-0')
    expect(previewPlace(run, 0, 10, 10)!.runs).toEqual([])
    expect(place(run, 0, 10, 10)).toBeTruthy()
    expect(previewPlace(run, 1, 12, 10)!.runs).toHaveLength(1)
    const ev = place(run, 1, 12, 10)
    expect(only(ev, 'cleared')[0]).toMatchObject({ energy: 4, combo: 1, mult: 1 })
    expect(run.world.ink.every((v) => v === 0)).toBe(true)
    expect(run.coins).toBe(COINS.line)
    expect(run.energy).toBe(4)
    expect(run.stats.lines).toBe(1)
  })

  it('refuses a bad spot without touching the run', () => {
    const run = testRun(PIT)
    give(run, 'I2-0')
    const before = JSON.stringify(run)
    expect(place(run, 0, 13, 10)).toBeNull()
    expect(place(run, 1, 10, 10)).toBeNull()
    expect(JSON.stringify(run)).toBe(before)
  })

  it('charges fill one by one and stop at four', () => {
    const run = testRun(PIT)
    const cap = chargeCap(16)
    for (let n = 0; n < 40; n++) {
      give(run, 'I4-0')
      place(run, 0, 10, 10 + (n % 4))
    }
    expect(run.charges).toBe(MAX_CHARGES)
    expect(run.energy).toBe(0)
    expect(cap).toBeGreaterThanOrEqual(5)
    expect(chargeCap(400)).toBeGreaterThan(chargeCap(16))
  })

  it('deals again once the tray is used up', () => {
    const run = testRun(PIT)
    give(run, 'I1-0')
    const ev = place(run, 0, 10, 10)
    expect(only(ev, 'dealt')).toHaveLength(1)
    expect(run.tray.filter(Boolean)).toHaveLength(3)
  })
})

describe('bombs', () => {
  it('peel one layer per damage, turn terrain into floor and pay for ore and core', () => {
    const run = testRun(PIT)
    setCell(run.world, at(14, 10), ORE)
    run.world.hp[at(14, 10)] = 1
    setCell(run.world, at(14, 11), STONE)
    setCell(run.world, at(14, 12), DIRT)
    run.inv = ['tron']
    arm(run, 0, at(13, 11))
    expect(run.coins).toBe(0)
    const ev = explode(run)
    const boom = only(ev, 'exploded')[0]
    expect(boom.cells.find((c) => c.i === at(14, 10))).toMatchObject({ broke: true, peeled: 1, kind: ORE })
    expect(boom.cells.find((c) => c.i === at(14, 11))).toMatchObject({ broke: false, peeled: 1 })
    expect(run.world.hp[at(14, 11)]).toBe(2)
    expect(boom.cells.find((c) => c.i === at(14, 12))).toMatchObject({ broke: true })
    expect(run.coins).toBe(COINS.ore)
    expect(boom.coins).toBe(COINS.ore)
    expect(area(run.world)).toBe(18)
    expect(run.stats).toMatchObject({ bombs: 1, broken: 2 })
  })

  it('preview matches what detonation hits', () => {
    const run = testRun(PIT)
    setCell(run.world, at(11, 9), ICE)
    run.inv = ['chuthap']
    const preview = previewBomb(run, 0, at(11, 11))!
    arm(run, 0, at(11, 11))
    const boom = only(explode(run), 'exploded')[0]
    const touched = boom.cells.map((c) => c.i).sort((a, b) => a - b)
    const expected = [...preview.hits].filter(([i, d]) => d > 0 || run.world.kind[i] === 0).map(([i]) => i)
    expect(touched).toEqual(expected.sort((a, b) => a - b))
  })

  it('a chain goes in order: the dropped order first, then what each blast touches, nearest first', () => {
    const run = testRun(['##########'], STONE, 5, 10)
    run.inv = ['tron', 'phao', 'phao']
    run.slots = 3
    arm(run, 1, at(13, 10)) // phao, far
    arm(run, 1, at(11, 10)) // phao, near
    arm(run, 0, at(10, 10)) // tron
    expect(run.armed.map((b) => b.at)).toEqual([at(13, 10), at(11, 10), at(10, 10)])
    const booms = only(explode(run), 'exploded')
    expect(booms.map((b) => [b.at, b.chain])).toEqual([[at(13, 10), 0], [at(11, 10), 1], [at(10, 10), 2]])
    expect(run.armed).toEqual([])
    expect(run.stats.bestChain).toBe(3)
  })

  it('bombs not dropped together still chain when a blast reaches them', () => {
    const run = testRun(['##########'], STONE, 5, 10)
    setCell(run.world, at(10, 9), ORE)
    run.world.hp[at(10, 9)] = 1
    setCell(run.world, at(9, 9), ORE)
    run.world.hp[at(9, 9)] = 1
    run.armed = [
      { type: 'tron', at: at(10, 10), dir: 0 },
      { type: 'phao', at: at(9, 10), dir: 0 },
    ]
    run.inv = ['phao']
    // drop a third bomb far away and set everything off
    arm(run, 0, at(6, 10))
    const booms = only(explode(run), 'exploded')
    expect(booms).toHaveLength(3)
    expect(booms[1]).toMatchObject({ at: at(9, 10), chain: 1 })
    // both ore broke in the first blast
    expect(booms[0].coins).toBe(COINS.ore * 2)
  })

  it('chain coins are multiplied', () => {
    const run = testRun(['##########'], STONE, 5, 10)
    setCell(run.world, at(12, 9), ORE)
    run.world.hp[at(12, 9)] = 1
    run.armed = [
      { type: 'phao', at: at(7, 10), dir: 0 },
      { type: 'phao', at: at(12, 10), dir: 0 },
    ]
    const ev = explode(run)
    expect(only(ev, 'exploded')[1].coins).toBe(Math.round(COINS.ore * 1.5))
    expect(only(ev, 'coins').map((c) => c.from)).toContain('chain')
  })

  it('Bom nhiệt hits metal three times as hard, Bom từ doubles ore, Pha lê pays per cell, core pays', () => {
    const run = testRun(PIT)
    setCell(run.world, at(14, 11), METAL)
    run.armed = [{ type: 'nhiet', at: at(13, 11), dir: 0 }]
    explode(run)
    expect(run.world.hp[at(14, 11)]).toBe(2)

    const magnet = testRun(PIT)
    setCell(magnet.world, at(16, 11), ORE)
    magnet.armed = [{ type: 'tu', at: at(13, 11), dir: 0 }]
    explode(magnet)
    expect(magnet.coins).toBe(COINS.ore * 2)

    const crystal = testRun(PIT, DIRT)
    crystal.armed = [{ type: 'phale', at: at(11, 11), dir: 0 }]
    const broke = only(explode(crystal), 'exploded')[0].cells.filter((c) => c.broke).length
    expect(crystal.coins).toBe(broke)

    const core = testRun(PIT, CORE)
    core.armed = [{ type: 'phanvatchat', at: at(11, 11), dir: 0 }]
    const n = only(explode(core), 'exploded')[0].cells.filter((c) => c.broke).length
    expect(n).toBe(49 - 16)
    expect(core.coins).toBe(n * COINS.core)
  })

  it('a timer bomb goes off after three placements at double damage, or earlier at normal damage', () => {
    const run = testRun(PIT)
    run.inv = ['hengio']
    arm(run, 0, at(13, 13))
    give(run, 'I1-0', 'I1-0', 'I1-0')
    expect(only(place(run, 0, 10, 10), 'tick')[0].left).toBe(2)
    place(run, 1, 11, 11)
    const ev = place(run, 2, 10, 12)
    expect(only(ev, 'exploded')).toHaveLength(1)
    expect(run.world.hp[at(14, 13)]).toBe(1) // stone 3 − 1 × 2

    const early = testRun(PIT)
    early.inv = ['hengio']
    arm(early, 0, at(13, 13))
    explode(early)
    expect(early.world.hp[at(14, 13)]).toBe(2)
  })

  it('a line through an armed bomb sets it off, also when the bomb fills the last gap', () => {
    const run = testRun(PIT)
    run.inv = ['phao']
    arm(run, 0, at(13, 10))
    give(run, 'I3-0', 'I1-0')
    const ev = place(run, 0, 10, 10)
    expect(only(ev, 'cleared')).toHaveLength(1)
    expect(only(ev, 'exploded')).toHaveLength(1)

    const gap = testRun(PIT)
    give(gap, 'I3-0', 'I1-0')
    place(gap, 0, 10, 10)
    gap.inv = ['phao']
    const boom = arm(gap, 0, at(13, 10))
    expect(only(boom, 'cleared')).toHaveLength(1)
    expect(only(boom, 'exploded')).toHaveLength(1)
    expect(gap.armed).toEqual([])
  })

  it('may be dropped on a placed block, never on terrain or another bomb', () => {
    const run = testRun(PIT)
    give(run, 'I1-0', 'I1-0')
    place(run, 0, 11, 11)
    run.inv = ['phao', 'phao']
    expect(arm(run, 0, at(20, 20))).toBeNull()
    expect(arm(run, 0, at(11, 11))).toBeTruthy()
    expect(arm(run, 0, at(11, 11))).toBeNull()
    expect(run.inv).toHaveLength(1)
  })
})
