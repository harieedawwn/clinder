import { describe, expect, it } from 'vitest'
import { answer, startBurst } from './quiz'
import { arm, explode, newRun, place } from './run'
import { deserialize, serialize } from './save'
import { botStep, makeBot } from './bot'
import type { RunState } from './types'
import { IDS } from './testkit'

/** A run well under way, with armed bombs, a question on screen and so on. */
function played(seed: number, moves: number): RunState {
  const run = newRun(IDS, seed)!
  const bot = makeBot('careful', seed)
  for (let i = 0; i < moves && run.status === 'playing'; i++) botStep(run, bot)
  return run
}

describe('save round trip', () => {
  it('restores an identical run at any moment, and it plays on the same way', () => {
    for (const moves of [0, 5, 23, 60, 150, 400]) {
      const run = played(11, moves)
      const copy = deserialize(serialize(run), IDS)!
      expect(copy).toEqual(run)
      const a = makeBot('careful', 5)
      const b = makeBot('careful', 5)
      for (let i = 0; i < 40; i++) {
        botStep(run, a)
        botStep(copy, b)
      }
      expect(copy).toEqual(run)
    }
  })

  it('round-trips mid-burst and with armed bombs', () => {
    const run = newRun(IDS, 2)!
    run.charges = 2
    startBurst(run)
    expect(deserialize(serialize(run), IDS)).toEqual(run)
    answer(run, 1)
    answer(run, 1)
    expect(run.offer).not.toBeNull()
    expect(deserialize(serialize(run), IDS)).toEqual(run)
    const armed = newRun(IDS, 2)!
    armed.inv = ['hengio']
    arm(armed, 0, armed.world.kind.indexOf(0))
    expect(deserialize(serialize(armed), IDS)).toEqual(armed)
    expect(explode(deserialize(serialize(armed))!)).toBeTruthy()
  })

  it('follows an edited set', () => {
    const run = newRun(IDS, 4)!
    run.charges = 1
    startBurst(run)
    const removed = run.ask!.item
    const ids = [...IDS.filter((id) => id !== removed), 'new']
    const copy = deserialize(serialize(run), ids)!
    expect(copy.learn.ids).toEqual(ids)
    expect(ids).toContain(copy.ask!.item)
    expect(deserialize(serialize(run), IDS.slice(0, 3))).toBeNull()
  })
})

describe('corrupt saves are rejected', () => {
  const good = () => {
    const run = played(3, 30)
    run.ask = null
    run.offer = null
    run.picks = 0
    return JSON.parse(serialize(run))
  }
  const cases: [string, (s: any) => void][] = [
    ['wrong version', (s) => (s.v = 2)],
    ['short world', (s) => s.world.kind.pop()],
    ['unknown terrain', (s) => (s.world.kind[0] = 99)],
    ['hp above the layers', (s) => (s.world.hp[0] = 99)],
    ['ink on terrain', (s) => (s.world.ink[0] = 1)],
    ['bad ink', (s) => (s.world.ink[s.world.kind.indexOf(0)] = 9)],
    ['unknown bomb', (s) => (s.inv = ['boom'])],
    ['too many bombs', (s) => (s.inv = Array(9).fill('tron'))],
    ['bomb on terrain', (s) => (s.armed = [{ type: 'tron', at: 0, dir: 0 }])],
    ['bomb off the map', (s) => (s.armed = [{ type: 'tron', at: -1, dir: 0 }])],
    ['bad direction', (s) => (s.armed = [{ type: 'tron', at: s.world.kind.indexOf(0), dir: 7 }])],
    ['unknown piece', (s) => (s.tray = [{ id: 'Z9', ink: 1 }, null, null])],
    ['empty tray', (s) => (s.tray = [null, null, null])],
    ['level out of range', (s) => (s.levels = { tron: 9 })],
    ['negative coins', (s) => (s.coins = -1)],
    ['charges over four', (s) => (s.charges = 5)],
    ['missing memory', (s) => delete s.learn.mem.q1],
    ['bad box', (s) => (s.learn.mem.q1.box = 9)],
    ['question not in the pool', (s) => (s.ask = { mode: 'burst', left: 1, right: 0, item: 'ghost' })],
    ['burst without the charge', (s) => ((s.charges = 0), (s.ask = { mode: 'burst', left: 1, right: 0, item: 'q1' }))],
    ['picks without an offer', (s) => (s.picks = 2)],
    ['stats missing', (s) => delete s.stats],
    ['rng missing', (s) => (s.rng = null)],
    ['bags broken', (s) => (s.bags = { 1: 'x' })],
    ['status unknown', (s) => (s.status = 'paused')],
  ]
  it.each(cases)('%s', (_name, damage) => {
    const save = good()
    expect(deserialize(JSON.stringify(save))).not.toBeNull()
    damage(save)
    expect(deserialize(JSON.stringify(save))).toBeNull()
  })

  it('garbage, half a file, other JSON', () => {
    const text = serialize(newRun(IDS, 1)!)
    for (const bad of ['', 'null', '[]', '{}', '"x"', text.slice(0, text.length / 2)]) expect(deserialize(bad)).toBeNull()
  })

  it('accepts any seed the UI passes, such as a timestamp', () => {
    const run = newRun(IDS, 1_798_000_000_000)!
    expect(deserialize(serialize(run), IDS)).toEqual(run)
  })

  it('a loaded run that passed the check never crashes the engine', () => {
    const run = newRun(IDS, 8)!
    const loaded = deserialize(serialize(run), IDS)!
    const slot = loaded.tray.findIndex(Boolean)
    expect(() => place(loaded, slot, 11, 11)).not.toThrow()
  })
})
