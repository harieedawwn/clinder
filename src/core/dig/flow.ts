// Shared steps every action ends with: a fresh tray, and noticing that the player is stuck.
import { INKS, RESCUE_QUESTIONS, TRAY } from './config'
import { breaksStreak, deal, MAX_STREAK } from './dealer'
import { pickItem } from './learn'
import { mods } from './perks'
import { SHAPE_BY_ID } from './pieces'
import { fitsAnywhere, lineMap, occupancy } from './pit'
import { int } from './rng'
import { area, FLOOR } from './terrain'
import type { DigEvent, RunState } from './types'

export function dealTray(run: RunState, events: DigEvent[]): void {
  const size = area(run.world)
  const m = mods(run)
  const before = run.recent
  run.tray = deal(run, {
    occ: occupancy(run.world, run.armed),
    w: run.world.w,
    lines: lineMap(run.world),
    area: m.bigEarly ? size * 1.5 : size,
    // lines get longer with the pit, so a dry spell has to be longer too before it means trouble
    struggling: run.dry >= 4 + Math.round(Math.sqrt(size) / 2),
  })
  // Khuôn đúc: every fifth piece is a single cell
  if (m.mold) mold(run, before)
  run.dealt += run.tray.length
  events.push({ e: 'dealt', tray: run.tray.map((p) => ({ ...p! })) })
}

/** A forced single cell, unless it would make a fourth in a row anywhere in the tray. */
function mold(run: RunState, before: readonly string[]): void {
  const fine = () => {
    const seen = [...before]
    return run.tray.every((p) => !p || (!breaksStreak(seen, p.id) && seen.push(p.id) > 0))
  }
  run.tray.forEach((p, k) => {
    if (!p || (run.dealt + k) % 5 !== 4) return
    const was = p.id
    p.id = 'I1-0'
    if (!fine()) p.id = was
  })
  run.recent = [...before, ...run.tray.map((p) => p!.id)].slice(-MAX_STREAK)
}

/** At least one piece of the tray can be placed now. */
export function anyFits(run: RunState): boolean {
  const occ = occupancy(run.world, run.armed)
  return run.tray.some((p) => !!p && fitsAnywhere(occ, run.world.w, SHAPE_BY_ID.get(p.id)!.cells))
}

/** Xẻng gãy: once per tray, a single cell joins the pieces when none of them fits. */
function shovel(run: RunState, events: DigEvent[]): void {
  if (run.tray.length > TRAY || anyFits(run) || !mods(run).shovel) return
  const occ = occupancy(run.world, run.armed)
  if (!occ.some((v, i) => !v && run.world.kind[i] === FLOOR)) return
  run.tray = [...run.tray, { id: 'I1-0', ink: 1 + int(run.rng, INKS) }]
  events.push({ e: 'shovel', tray: run.tray.map((p) => p && { ...p }) })
}

/** No move, no bomb and no question left to earn one with: only the rescue remains. */
export const isStuck = (run: RunState): boolean =>
  !run.inv.length && !run.armed.length && !run.charges && !run.picks && !anyFits(run)

export function settle(run: RunState, events: DigEvent[]): void {
  if (run.status !== 'playing' || run.ask || run.offer) return
  shovel(run, events)
  if (!isStuck(run)) return
  events.push({ e: 'stuck' })
  if (run.rescues <= 0) {
    run.status = 'over'
    events.push({ e: 'over' })
    return
  }
  run.rescues--
  const item = pickItem(run.learn, run.rng)
  run.ask = { mode: 'rescue', left: RESCUE_QUESTIONS, right: 0, item }
  events.push({ e: 'asked', item, mode: 'rescue', left: RESCUE_QUESTIONS })
}
