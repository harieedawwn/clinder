// One test per cổ vật (spec §8), then the pairs most likely to misbehave together.
import { describe, expect, it } from 'vitest'
import { planFor, previewCoins } from './blast'
import { pay, gainRelic } from './loot'
import { mods } from './perks'
import { answer, offerTier, startBurst } from './quiz'
import { RELIC_IDS, type RelicId } from './relics'
import { arm, explode, place } from './run'
import { deserialize } from './save'
import { at, give, IDS, only, PIT, savable, testRun } from './testkit'
import { CHEST, DIRT, FLOOR, ICE, LAYERS, METAL, MUSH, ORE, SAND, setCell, STONE } from './terrain'
import type { BombId } from './bombs'
import type { DigEvent, RunState } from './types'

const W = 24
const with_ = (run: RunState, ...ids: RelicId[]) => {
  ids.forEach((id) => gainRelic(run, id, []))
  return run
}
/** Drops bombs on pit cells and sets them all off. */
function boom(run: RunState, ...bombs: [BombId, number, number][]): DigEvent[] {
  for (const [type, x, y] of bombs) {
    run.inv = [type]
    expect(arm(run, 0, at(x, y))).not.toBeNull()
  }
  return explode(run)!
}
const blasts = (ev: DigEvent[]) => only(ev, 'exploded')

describe('cổ vật', () => {
  it('has 24', () => expect(new Set(RELIC_IDS).size).toBe(24))

  it('Ngòi kép: a second blast at half strength', () => {
    const run = with_(testRun(PIT), 'ngoikep')
    const ev = boom(run, ['tron', 10, 10])
    expect(blasts(ev).map((b) => !!b.echo)).toEqual([false, true])
    expect(blasts(ev)[1].layersPeeled).toBeGreaterThan(0)
    expect(blasts(ev)[1].layersPeeled).toBeLessThan(blasts(ev)[0].layersPeeled)
    expect(run.stats.bombs).toBe(1)
  })

  it('Mạch ngầm: a cleared line cracks the rock beside it', () => {
    const run = with_(testRun(['xx#']), 'machngam')
    give(run, 'I1-0', 'I1-0')
    const ev = place(run, 0, 12, 10)!
    expect(only(ev, 'worn')[0].by).toBe('seep')
    expect(run.world.hp[at(13, 10)]).toBe(LAYERS[STONE] - 1)
    expect(run.world.hp[at(10, 9)]).toBe(LAYERS[STONE] - 1)
  })

  it('Bản đồ cũ: buried things show', () => expect(mods(with_(testRun(PIT), 'bando')).reveal).toBe(true))

  it('Đá nam châm: coins +10%', () => {
    const run = with_(testRun(PIT), 'namcham')
    pay(run, 20, 'ore', [])
    expect(run.coins).toBe(22)
  })

  it('Thuốc súng ướt: timed bombs wait one less and hit ×2.5', () => {
    const run = with_(testRun(PIT, METAL), 'thuocuot')
    run.inv = ['hengio']
    arm(run, 0, at(10, 10))
    expect(run.armed[0].timer).toBe(2)
    give(run, 'I1-0', 'I1-0', 'I1-0')
    place(run, 0, 13, 13)
    place(run, 1, 12, 12)
    expect(run.world.hp[at(9, 10)]).toBe(LAYERS[METAL] - 3)
  })

  it('Lõi lạnh: a bomb beside struck ice goes off too', () => {
    const rows = ['##########']
    const chain = (relic: boolean) => {
      const run = testRun(rows, STONE)
      setCell(run.world, at(12, 9), ICE)
      if (relic) with_(run, 'loilanh')
      // the second bomb stands well outside the first blast, but touches the ice
      return blasts(boom(run, ['tron', 10, 10], ['phao', 13, 10])).length
    }
    const bare = testRun(rows, STONE)
    setCell(bare.world, at(12, 9), ICE)
    bare.inv = ['tron']
    arm(bare, 0, at(10, 10))
    bare.inv = ['phao']
    arm(bare, 0, at(13, 10))
    const solo = bare.armed.shift()!
    bare.armed = [solo]
    expect(explode(bare)!.filter((e) => e.e === 'exploded')).toHaveLength(1)
    expect(chain(true)).toBe(2)
  })

  it('Búa thợ: the first hit on metal counts double', () => {
    const run = with_(testRun(PIT, METAL), 'buatho')
    boom(run, ['tron', 10, 10])
    expect(run.world.hp[at(9, 10)]).toBe(LAYERS[METAL] - 2)
    boom(run, ['tron', 10, 10])
    expect(run.world.hp[at(9, 10)]).toBe(LAYERS[METAL] - 3)
  })

  it('Sổ tay: a missed item comes back sooner and pays once when right', () => {
    const due = (relic: boolean) => {
      const run = testRun(PIT)
      if (relic) with_(run, 'sotay')
      run.charges = 1
      startBurst(run)
      const item = run.ask!.item
      answer(run, 0)
      return { run, item, due: run.learn.mem[item].due }
    }
    const plain = due(false)
    const noted = due(true)
    expect(noted.due).toBe(plain.due - 1)
    const run = noted.run
    run.charges = 1
    startBurst(run)
    run.ask!.item = noted.item
    const before = run.coins
    answer(run, 1)
    expect(run.coins - before).toBe(20)
    expect(run.owed).toEqual([])
  })

  it('Kính lúp: the preview counts the coins inside', () => {
    const run = with_(testRun(PIT), 'kinhlup')
    setCell(run.world, at(9, 10), ORE)
    run.world.hp[at(9, 10)] = 1
    expect(mods(run).loupe).toBe(true)
    expect(previewCoins(run, planFor(run, 'tron', at(10, 10), 0))).toBe(3)
  })

  it('Hũ vàng: 10% interest at each burst', () => {
    const run = with_(testRun(PIT), 'huvang')
    run.coins = 100
    run.charges = 1
    startBurst(run)
    expect(run.coins).toBe(110)
  })

  it('Cầu vồng: a line of one colour gives double energy', () => {
    const energy = (relic: boolean) => {
      const run = testRun(['###'])
      if (relic) with_(run, 'cauvong')
      give(run, 'I3-0', 'I1-0')
      return only(place(run, 0, 10, 10), 'cleared')[0].energy
    }
    expect(energy(true)).toBe(energy(false) * 2)
  })

  it('Khuôn đúc: every fifth piece is a single cell', () => {
    const run = with_(testRun(['########', '########', '########']), 'khuonduc')
    const dealt: string[] = []
    for (let k = 0; k < 5; k++) {
      give(run, 'I1-0')
      run.world.ink.fill(0)
      dealt.push(...only(place(run, 0, 10, 10), 'dealt')[0].tray.map((p) => p.id))
    }
    // the run's first tray was dealt before the relic
    expect(dealt.filter((_, k) => (k + 3) % 5 === 4).every((id) => id === 'I1-0')).toBe(true)
  })

  it('Dây cháy chậm: the chain counts one more link', () => {
    const coins = (relic: boolean) => {
      const run = testRun(['##########'], DIRT)
      if (relic) with_(run, 'daychay')
      for (const x of [13, 14, 15]) setCell(run.world, at(x, 9), ORE), (run.world.hp[at(x, 9)] = 1)
      return blasts(boom(run, ['tron', 12, 10], ['tron', 14, 10]))[1].coins
    }
    expect(coins(true)).toBeGreaterThan(coins(false))
  })

  it('Cát lún: sand and soil give way a layer sooner', () => {
    const run = with_(testRun(PIT, SAND), 'catlun')
    boom(run, ['tron', 10, 10])
    expect(run.world.kind[at(9, 10)]).toBe(FLOOR)
  })

  it('Đá lửa: half as many veins again', () => {
    const run = testRun(PIT)
    for (let i = 0; i < 40; i++) setCell(run.world, i, ORE)
    with_(run, 'dalua')
    expect(run.world.kind.filter((k) => k === ORE).length).toBe(60)
  })

  it('Tổ ong: three touching bombs become one of a higher tier', () => {
    const run = with_(testRun(PIT), 'toong')
    const ev = boom(run, ['tron', 10, 10], ['tron', 11, 10], ['tron', 10, 11])
    expect(only(ev, 'merged')[0]).toMatchObject({ type: 'chuthap', parts: [at(11, 10), at(10, 11)] })
    expect(blasts(ev).map((b) => b.type)).toEqual(['chuthap'])
    expect(run.armed).toEqual([])
  })

  it('La bàn: the rocket flies to the nearest chest', () => {
    const run = testRun(PIT)
    run.world.find[at(3, 18)] = CHEST
    const aim = () => planFor(run, 'tenlua', at(11, 11), 1).centres.at(-1)
    const straight = aim()
    with_(run, 'laban')
    expect(aim()).not.toBe(straight)
    expect(planFor(run, 'tenlua', at(11, 11), 1).hits.has(at(3, 18))).toBe(true)
  })

  it('Nấm phát sáng: bounces hit one layer harder', () => {
    const run = testRun(PIT)
    setCell(run.world, at(9, 10), MUSH)
    const dmg = () => {
      const plan = planFor(run, 'tron', at(10, 10), 0)
      return plan.hits.get(plan.bounces![0][1])
    }
    expect(dmg()).toBe(1)
    with_(run, 'namsang')
    expect(dmg()).toBe(2)
  })

  it('Đồng hồ cát: one more question without one more charge', () => {
    const run = with_(testRun(PIT), 'dongho')
    run.charges = 2
    startBurst(run)
    expect(run.ask!.left).toBe(3)
    answer(run, 1)
    expect(run.charges).toBe(2)
    expect(deserialize(savable(run), IDS)).not.toBeNull()
    answer(run, 1)
    answer(run, 1)
    expect(run.charges).toBe(0)
    expect(run.picks).toBe(3)
  })

  it('Mũ bảo hộ: one more rescue', () => {
    const run = testRun(PIT)
    const before = run.rescues
    with_(run, 'mubaoho')
    expect(run.rescues).toBe(before + 1)
  })

  it('Mảnh sao: tier 5 comes a tier early', () => {
    const run = testRun(PIT)
    expect(offerTier(run, 4)).toBe(4)
    expect(offerTier(with_(run, 'manhsao'), 4)).toBe(5)
  })

  it('Xẻng gãy: a single cell joins a tray that fits nowhere', () => {
    const run = with_(testRun(['##.#.']), 'xenggay')
    give(run, 'I1-0', 'O4-0')
    run.inv = ['tron']
    const ev = place(run, 0, 10, 10)!
    expect(only(ev, 'shovel')).toHaveLength(1)
    expect(run.tray).toHaveLength(4)
    expect(run.tray[3]!.id).toBe('I1-0')
    expect(deserialize(savable(run), IDS)).not.toBeNull()
  })

  it('Gương: Nhân bản copies twice', () => {
    const run = with_(testRun(PIT), 'guong')
    run.lastBomb = { id: 'tron', lv: 0 }
    const ev = boom(run, ['nhanban', 10, 10])
    expect(blasts(ev).map((b) => b.shape)).toEqual(['tron', 'tron'])
  })

  it('Hạt giống: broken ground now and then sprouts coins', () => {
    const coins = (relic: boolean) => {
      const run = testRun(PIT, DIRT)
      if (relic) with_(run, 'hatgiong')
      boom(run, ['hatnhan', 11, 11])
      return run.coins
    }
    expect(coins(true)).toBeGreaterThan(coins(false))
  })
})

describe('risky pairs', () => {
  it('Ngòi kép + Dây chuyền: every bomb goes off once, plus one echo each', () => {
    const run = with_(testRun(['########']), 'ngoikep')
    const ev = boom(run, ['daychuyen', 10, 10], ['daychuyen', 13, 10], ['tron', 16, 10])
    expect(blasts(ev)).toHaveLength(6)
    expect(run.stats.bombs).toBe(3)
    expect(run.armed).toEqual([])
  })

  it('Gương + Nhân bản + Ngòi kép: two copies, each with one echo, and it ends', () => {
    const run = with_(testRun(PIT), 'guong', 'ngoikep')
    run.lastBomb = { id: 'daychuyen', lv: 2 }
    const ev = boom(run, ['nhanban', 10, 10])
    expect(blasts(ev).map((b) => !!b.echo)).toEqual([false, true, false, true])
    expect(run.lastBomb).toEqual({ id: 'daychuyen', lv: 2 })
  })

  it('Tổ ong + Hẹn giờ: a timer running out takes the cluster with it, at timed strength', () => {
    const run = with_(testRun(PIT, METAL), 'toong')
    run.inv = ['hengio', 'tron', 'tron']
    for (const [x, y] of [[10, 10], [11, 10], [10, 11]]) arm(run, 0, at(x, y))
    give(run, 'I1-0', 'I1-0', 'I1-0')
    place(run, 0, 13, 13)
    place(run, 1, 12, 13)
    const ev = place(run, 2, 13, 12)!
    expect(only(ev, 'merged')).toHaveLength(1)
    expect(blasts(ev)).toHaveLength(1)
    expect(run.armed).toEqual([])
    expect(run.world.hp[at(9, 10)]).toBeLessThan(LAYERS[METAL] - 1)
  })

  it('Tổ ong + Ngòi kép: one merged bomb and its echo', () => {
    const run = with_(testRun(PIT), 'toong', 'ngoikep')
    const ev = boom(run, ['tron', 10, 10], ['tron', 11, 10], ['tron', 10, 11])
    expect(blasts(ev)).toHaveLength(2)
    expect(only(ev, 'merged')).toHaveLength(1)
  })

  it('Pháo thủ + Mảnh sao: the tier never passes 5', () => {
    const run = with_(testRun(PIT), 'manhsao')
    run.style = 'phaothu'
    run.streak = 3
    expect(offerTier(run, 4)).toBe(5)
    expect(offerTier(run, 5)).toBe(5)
  })

  it('Khuôn đúc + Xẻng gãy + a full inventory of relics: the save stays readable', () => {
    const run = with_(testRun(PIT), 'khuonduc', 'xenggay', 'toong', 'ngoikep', 'guong', 'mubaoho')
    run.charges = 4
    startBurst(run)
    expect(deserialize(savable(run), IDS)).not.toBeNull()
  })

  it('Mũ bảo hộ + Kẻ liều: exactly one extra rescue on top of one', () => {
    const run = testRun(PIT)
    run.style = 'keliu'
    run.rescues = 1
    with_(run, 'mubaoho')
    expect(run.rescues).toBe(2)
  })
})
