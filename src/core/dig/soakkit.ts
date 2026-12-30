// Test helper: seeded bot runs through the real engine, checking the invariants of docs/spec/blocks-v3.md §3.
import { expect } from 'vitest'
import { botStep, makeBot, type Bot } from './bot'
import { MAX_CHARGES } from './config'
import { placeableAll } from './dealer'
import { SHAPE_BY_ID } from './pieces'
import { lineMap, occupancy } from './pit'
import { newRun } from './run'
import { deserialize, serialize } from './save'
import { area, FLOOR, LAYERS } from './terrain'
import type { RunState } from './types'

export const POOL = Array.from({ length: 24 }, (_, i) => `q${i + 1}`)
/** Runs per batch: the two soak files together make 200 per player. */
export const RUNS = 100
/** Actions per run: a long sitting, far past phá đảo for a learner. */
const ACTIONS = 600

interface Result {
  lost: number
  won: number
  area: number
  questions: number
  bombs: number
  worstStreak: number
  unplaceable: number
  deals: number
}

function invariants(run: RunState) {
  expect(run.charges).toBeGreaterThanOrEqual(0)
  expect(run.charges).toBeLessThanOrEqual(MAX_CHARGES)
  expect(run.coins).toBeGreaterThanOrEqual(0)
  expect(run.inv.length).toBeLessThanOrEqual(run.slots)
  for (let i = 0; i < run.world.kind.length; i++) {
    const floor = run.world.kind[i] === FLOOR
    if (floor ? run.world.hp[i] !== 0 : run.world.hp[i] < 1 || run.world.hp[i] > LAYERS[run.world.kind[i]] || run.world.ink[i] !== 0) {
      throw new Error(`cell ${i} is inconsistent`)
    }
  }
}

export function soak(kind: Bot['kind'], first: number): Result {
  const out: Result = { lost: 0, won: 0, area: 0, questions: 0, bombs: 0, worstStreak: 0, unplaceable: 0, deals: 0 }
  for (let seed = first; seed < first + RUNS; seed++) {
    const run = newRun(POOL, seed)!
    const bot = makeBot(kind, seed)
    let last = ''
    let streak = 0
    for (let n = 0; n < ACTIONS && run.status === 'playing'; n++) {
      const events = botStep(run, bot)
      expect(events, `seed ${seed} step ${n}`).not.toBeNull()
      for (const ev of events!) {
        if (ev.e !== 'dealt') continue
        out.deals++
        for (const p of ev.tray) {
          streak = p.id === last ? streak + 1 : 1
          last = p.id
          out.worstStreak = Math.max(out.worstStreak, streak)
        }
        const shapes = ev.tray.map((p) => SHAPE_BY_ID.get(p.id)!)
        const occ = occupancy(run.world, run.armed)
        if (!placeableAll(occ, run.world.w, lineMap(run.world), shapes, { n: 20_000 })) out.unplaceable++
      }
      if (n % 50 === 0) {
        invariants(run)
        expect(deserialize(serialize(run), POOL), `seed ${seed} step ${n}`).not.toBeNull()
      }
    }
    if (run.status === 'over') out.lost++
    if (run.won) out.won++
    out.area += area(run.world) / RUNS
    out.questions += run.stats.questions / RUNS
    out.bombs += run.stats.bombs / RUNS
  }
  return out
}
