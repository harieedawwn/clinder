// The lối chơi, the mine twists, việc phụ, Độ sâu, finds and Mỏ hôm nay.
import { describe, expect, it } from 'vitest'
import { BIOME_IDS } from './biomes'
import { planFor } from './blast'
import { chargeCap, RESCUES } from './config'
import { CONTRACT_IDS, pickContract } from './contracts'
import { capOf } from './energy'
import { genWorld, PLAIN } from './gen'
import { gainRelic, pay } from './loot'
import { newRun } from './run'
import { answer, offerTier, startBurst } from './quiz'
import { emptyRecords, isNew, parseRecords, startRecord, updateRecords } from './records'
import { arm, explode, place } from './run'
import { deserialize, serialize } from './save'
import { daily, rollChoices } from './setup'
import { price } from './shop'
import { STYLE_IDS } from './styles'
import { at, give, IDS, only, PIT, savable, testRun } from './testkit'
import { area, CHEST, DIRT, FLOOR, FOSSIL, HOLLOW, HOT, ICE, isChest, LAYERS, MUSH, ORE, SAND, setCell, SPRING, STONE, VAULT, VEIN, WALL } from './terrain'
import type { BombId } from './bombs'
import type { StyleId } from './styles'
import type { DigEvent, RunState } from './types'

const as = (style: StyleId, seed = 1) => newRun(IDS, seed, 'smart', { style })!
function boom(run: RunState, type: BombId, x: number, y: number): DigEvent[] {
  run.inv = [type]
  arm(run, 0, at(x, y, run.world.w))
  return explode(run)!
}
const chests = (find: number[]) => find.filter(isChest).length

describe('lối chơi', () => {
  it('has 8', () => expect(new Set(STYLE_IDS).size).toBe(8))

  it('Thợ mỏ: ore pays half again', () => {
    const coins = (style: StyleId | null) => {
      const run = testRun(PIT)
      run.style = style
      setCell(run.world, at(9, 10), ORE)
      run.world.hp[at(9, 10)] = 1
      boom(run, 'tron', 10, 10)
      return run.coins
    }
    expect([coins(null), coins('thomo')]).toEqual([3, 5])
  })

  it('Pháo thủ: a tier up after two right in a row (its bigger pit already slows the bar)', () => {
    const run = testRun(PIT)
    run.style = 'phaothu'
    run.streak = 2
    expect(offerTier(run, 1)).toBe(2)
    run.streak = 1
    expect(offerTier(run, 1)).toBe(1)
    expect(capOf(run)).toBe(Math.round(chargeCap(16) * 0.8))
  })

  it('Kiến trúc sư: lines of five or more give double energy', () => {
    const energy = (style: StyleId | null) => {
      const run = testRun(['xxxx#'])
      run.style = style
      give(run, 'I1-0', 'I1-0')
      return only(place(run, 0, 14, 10), 'cleared')[0].energy
    }
    expect(energy('kientruc')).toBe(energy(null) * 2)
  })

  it('Nhà giả kim: Xưởng 30% cheaper', () => {
    const run = as('giakim')
    expect(price(run, 'reroll')).toBe(7)
    expect(price(run, 'slot')).toBe(21)
  })

  it('Kẻ liều: coins ×2, one rescue', () => {
    const run = as('keliu')
    pay(run, 5, 'ore', [])
    expect([run.coins, run.rescues]).toEqual([10, 1])
  })

  it('Thủ kho: one more bomb slot, same price ladder', () => {
    const run = as('thukho')
    expect(run.slots).toBe(4)
    expect(price(run, 'slot')).toBe(30)
  })

  it('Học giả: three right in a row earn an extra pick', () => {
    const run = testRun(PIT)
    run.style = 'hocgia'
    run.charges = 3
    startBurst(run)
    for (let k = 0; k < 3; k++) answer(run, 1)
    expect(run.picks).toBe(4)
    expect(deserialize(savable(run), IDS)).not.toBeNull()
  })

  it('Thợ săn: twice the chests', () => {
    expect(chests(as('thosan').world.find)).toBeGreaterThanOrEqual(chests(newRun(IDS, 1)!.world.find) * 1.8)
  })
})

describe('mines', () => {
  const run = (biome: (typeof BIOME_IDS)[number], seed = 4) => newRun(IDS, seed, 'smart', { biome })!

  it('every mine builds the same map from the same seed, with a soft first ring', () => {
    for (const biome of BIOME_IDS) {
      const a = run(biome).world
      expect(a).toEqual(run(biome).world)
      expect([LAYERS[a.kind[at(18, 18, a.w)]], area(a)]).toEqual([1, 4])
      expect(deserialize(serialize(run(biome)), IDS)).not.toBeNull()
    }
  })

  it('Đồi cỏ: balanced, none of the special ground', () => {
    const kinds = new Set(run('doico').world.kind)
    for (const k of [SAND, HOT, WALL, MUSH]) expect(kinds.has(k)).toBe(false)
  })

  it('Sa mạc: a blast beside sand slides one cell of it into the pit; twice the chests', () => {
    const r = testRun(['######'], SAND)
    r.biome = 'samac'
    const ev = boom(r, 'phao', 10, 10)
    const slid = only(ev, 'collapsed')
    expect(slid).toHaveLength(1)
    expect(r.world.kind[slid[0].from]).toBe(SAND)
    expect(r.world.ink[slid[0].at]).toBe(7)
    expect(deserialize(savable(r), IDS)).not.toBeNull()
    expect(chests(run('samac').world.find)).toBeGreaterThan(chests(run('doico').world.find) * 1.8)
  })

  it('Núi băng: rolling and bouncing bombs go twice as far', () => {
    const r = testRun(['########'])
    const reach = (type: BombId) => Math.max(...planFor(r, type, at(10, 10), 1).centres.map((i) => i % 24))
    const near = [reach('lan'), reach('nay')]
    r.biome = 'bang'
    expect(reach('lan') - 10).toBeGreaterThanOrEqual((near[0] - 10) * 2 - 1)
    expect(reach('nay') - 10).toBe((near[1] - 10) * 2)
    expect(run('bang').world.kind.filter((k) => k === ICE).length).toBeGreaterThan(run('doico').world.kind.filter((k) => k === ICE).length)
  })

  it('Núi lửa: broken hot rock leaves lava that goes off after the next turn', () => {
    const r = testRun(PIT, STONE)
    r.biome = 'lua'
    setCell(r.world, at(9, 10), HOT)
    r.world.hp[at(9, 10)] = 1
    boom(r, 'tron', 10, 10)
    expect(r.world.lava).toEqual([at(9, 10)])
    expect(deserialize(savable(r), IDS)).not.toBeNull()
    const before = r.world.hp[at(8, 10)]
    give(r, 'I1-0', 'I1-0')
    const ev = place(r, 0, 13, 13)!
    expect(only(ev, 'erupted')).toHaveLength(1)
    expect(r.world.hp[at(8, 10)]).toBe(before - 1)
    expect(r.world.lava).toEqual([])
  })

  it('Núi lửa: fire ore pays double', () => {
    const r = testRun(PIT)
    r.biome = 'lua'
    setCell(r.world, at(9, 10), ORE)
    r.world.hp[at(9, 10)] = 1
    boom(r, 'tron', 10, 10)
    expect(r.coins).toBe(6)
  })

  it('Mỏ cổ: vaults walled in, each with a relic', () => {
    const world = run('co').world
    const vaults = world.find.flatMap((f, i) => (f === VAULT ? [i] : []))
    expect(vaults.length).toBeGreaterThanOrEqual(3)
    for (const v of vaults) expect([world.kind[v - 1], world.kind[v + 1], world.kind[v - 40], world.kind[v + 40]]).toEqual([WALL, WALL, WALL, WALL])
    const r = testRun(PIT, DIRT)
    r.world.find[at(9, 10)] = VAULT
    r.stats.chests = 3
    boom(r, 'tron', 10, 10)
    expect(r.relics).toHaveLength(1)
  })

  it('Rừng nấm: mushrooms throw the blast on, and grow back at the edge', () => {
    const r = testRun(PIT)
    r.biome = 'nam'
    setCell(r.world, at(9, 10), MUSH)
    const [ev] = only(boom(r, 'tron', 10, 10), 'exploded')
    expect(ev.bounces).toEqual([[at(9, 10), at(7, 10)]])
    r.stats.placed = 7
    give(r, 'I1-0', 'I1-0')
    const floor = area(r.world)
    const [grown] = only(place(r, 0, 13, 13), 'regrown')
    expect(r.world.kind[grown.at]).toBe(MUSH)
    expect(area(r.world)).toBe(floor)
  })
})

describe('buried things', () => {
  const dug = (find: number) => {
    const r = testRun(PIT, DIRT)
    r.world.find[at(9, 10)] = find
    if (find === VEIN) setCell(r.world, at(9, 10), ORE), (r.world.hp[at(9, 10)] = 1), (r.world.find[at(9, 10)] = VEIN)
    return { r, ev: boom(r, 'tron', 10, 10) }
  }

  it('the first chest holds a relic', () => expect(dug(CHEST).r.relics).toHaveLength(1))
  it('a hollow rock sets its bomb off in the same chain', () => expect(only(dug(HOLLOW).ev, 'exploded')).toHaveLength(2))
  it('a spring loosens the ground without breaking it', () => {
    const r = testRun(PIT, STONE)
    setCell(r.world, at(9, 10), DIRT)
    r.world.find[at(9, 10)] = SPRING
    const ev = boom(r, 'tron', 10, 10)
    expect(only(ev, 'worn')[0].by).toBe('spring')
    expect(r.world.hp[at(7, 10)]).toBe(2)
  })
  it('a fossil is reported for Sổ mỏ and pays', () => {
    const { r, ev } = dug(FOSSIL)
    expect(only(ev, 'found')[0].fossil).toBeDefined()
    expect(r.coins).toBe(5)
    expect(updateRecords(emptyRecords(), r, ev).fossils.reduce((a, b) => a + b)).toBe(1)
  })
  it('a rare vein pays much more', () => expect(dug(VEIN).r.coins).toBe(13))
})

describe('việc phụ', () => {
  const offered = () => {
    const r = testRun(PIT, DIRT)
    r.contracts = [...CONTRACT_IDS]
    return r
  }

  it('is offered three at a time, or not at all', () => {
    expect(newRun(IDS, 1, 'smart', { contract: true })!.contracts).toHaveLength(3)
    expect(newRun(IDS, 1)!.contracts).toEqual([])
    const r = offered()
    expect(pickContract(r, null)).toEqual([])
    expect(r.contract).toBeNull()
  })

  it('pays a relic once when done', () => {
    const r = offered()
    pickContract(r, CONTRACT_IDS.indexOf('streak'))
    r.charges = 4
    startBurst(r)
    for (let k = 0; k < 4; k++) answer(r, 1)
    expect(r.contract).toMatchObject({ have: 4, done: false })
    r.offer = null
    r.picks = 0
    r.charges = 2
    startBurst(r)
    answer(r, 1)
    answer(r, 1)
    expect(r.contract!.done).toBe(true)
    expect(r.relics).toHaveLength(1)
  })

  it('counts chests, ore, long lines, chains and the flag', () => {
    for (const id of CONTRACT_IDS.filter((c) => c !== 'streak')) {
      const r = offered()
      pickContract(r, CONTRACT_IDS.indexOf(id))
      if (id === 'line') {
        for (let x = 10; x < 16; x++) setCell(r.world, at(x, 10), FLOOR)
        for (let x = 11; x < 16; x++) r.world.ink[at(x, 10)] = 1
        give(r, 'I1-0', 'I1-0')
        place(r, 0, 10, 10)
      } else if (id === 'chain') {
        r.inv = ['tron', 'tron', 'tron']
        for (const x of [10, 11, 12]) arm(r, 0, at(x, 10))
        explode(r)
      } else {
        if (id === 'chests') {
          for (const x of [10, 11, 12]) r.world.find[at(x, 9)] = CHEST
        } else if (id === 'ore') {
          for (let x = 7; x < 17; x++) setCell(r.world, at(x, 9), ORE), (r.world.hp[at(x, 9)] = 1)
        } else r.contract!.at = at(9, 10)
        boom(r, id === 'ore' ? 'hatnhan' : 'tron', 11, 10)
        if (id === 'corner') boom(r, 'tron', 10, 10)
      }
      expect(r.contract!.done, id).toBe(true)
      expect(r.relics.length, id).toBeGreaterThan(0)
    }
  })
})

describe('Độ sâu', () => {
  const at10 = () => newRun(IDS, 3, 'smart', { depth: 10 })!

  it('each level adds its rule', () => {
    const run = at10()
    expect(run.slots).toBe(2)
    expect(run.rescues).toBe(RESCUES - 2)
    expect(capOf(run)).toBe(Math.round(chargeCap(4) * 1.1))
    expect(price(run, 'reroll')).toBe(12)
    expect(chests(run.world.find)).toBeLessThan(chests(newRun(IDS, 3)!.world.find))
    expect(deserialize(serialize(run), IDS)).not.toBeNull()
  })

  it('is unlocked one level at a time by phá đảo, and keeps a record per level', () => {
    const run = newRun(IDS, 3, 'smart', { depth: 2 })!
    run.playMs = 60_000
    run.score = 90
    const r = updateRecords(emptyRecords(), run, [{ e: 'phaDao', mastered: 12, total: 12 }])
    expect(r.unlocked).toBe(3)
    expect(r.depths[2]).toEqual({ score: 90, fastestMs: 60_000 })
    expect(parseRecords(JSON.stringify(r))).toEqual(r)
  })
})

describe('run start', () => {
  it('offers three different mines and lối chơi', () => {
    for (let seed = 0; seed < 50; seed++) {
      const c = rollChoices(seed)
      expect(new Set(c.biomes).size).toBe(3)
      expect(new Set(c.styles).size).toBe(3)
    }
  })

  it('Mỏ hôm nay is the same all day and keeps its own record', () => {
    expect(daily('2026-12-30')).toEqual(daily('2026-12-30'))
    expect(daily('2026-12-30')).not.toEqual(daily('2026-12-31'))
    const d = daily('2026-12-30')
    const run = newRun(IDS, d.seed, 'smart', { biome: d.biome, style: d.style, daily: d.day })!
    run.score = 40
    const once = updateRecords(emptyRecords(), run, [])
    run.score = 20
    expect(updateRecords(once, run, []).daily).toEqual({ day: d.day, score: 40, won: false })
  })

  it('a new player is one with an empty book', () => {
    expect(isNew(emptyRecords())).toBe(true)
    const run = newRun(IDS, 1)!
    expect(isNew(startRecord(emptyRecords(), run))).toBe(false)
  })

  it('a save from before the mines goes on as Đồi cỏ', () => {
    const run = newRun(IDS, 5)!
    const old = JSON.parse(serialize(run))
    old.v = 1
    for (const k of ['biome', 'style', 'depth', 'daily', 'relics', 'shelf', 'rescues', 'contracts', 'contract', 'dealt', 'owed']) delete old[k]
    delete old.world.find
    delete old.world.lava
    delete old.stats.chests
    const back = deserialize(JSON.stringify(old), IDS)!
    expect(back.biome).toBe('doico')
    expect(back.world.find.every((f) => !f)).toBe(true)
  })

  it('the map of Đồi cỏ is the same as the plain one', () => expect(genWorld(9).kind).toEqual(genWorld(9, PLAIN).kind))

  it('a relic can never be held twice or past six', () => {
    const run = testRun(PIT)
    for (const x of [8, 9, 10, 11, 12, 13, 14, 15]) run.world.find[at(x, 9)] = VAULT
    boom(run, 'hatnhan', 11, 11)
    expect(run.relics).toHaveLength(6)
    expect(new Set(run.relics).size).toBe(6)
    expect(deserialize(savable(run), IDS)).not.toBeNull()
  })
})

describe('phá đảo stays by mastery', () => {
  it('no relic, style or contract wins a run', () => {
    const run = newRun(IDS, 2, 'smart', { style: 'keliu', contract: true })!
    pickContract(run, 0)
    for (const id of ['mubaoho', 'dongho', 'manhsao'] as const) gainRelic(run, id, [])
    run.charges = 4
    startBurst(run)
    while (run.ask) answer(run, 1)
    expect(run.won).toBe(false)
  })
})
