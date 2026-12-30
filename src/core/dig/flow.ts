// Shared steps every action ends with: a fresh tray, and noticing that the player is stuck.
import { RESCUE_QUESTIONS } from './config'
import { deal } from './dealer'
import { pickItem } from './learn'
import { SHAPE_BY_ID } from './pieces'
import { fitsAnywhere, lineMap, occupancy } from './pit'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export function dealTray(run: RunState, events: DigEvent[]): void {
  const size = area(run.world)
  run.tray = deal(run, {
    occ: occupancy(run.world, run.armed),
    w: run.world.w,
    lines: lineMap(run.world),
    area: size,
    // lines get longer with the pit, so a dry spell has to be longer too before it means trouble
    struggling: run.dry >= 4 + Math.round(Math.sqrt(size) / 2),
  })
  events.push({ e: 'dealt', tray: run.tray.map((p) => ({ ...p! })) })
}

/** At least one piece of the tray can be placed now. */
export function anyFits(run: RunState): boolean {
  const occ = occupancy(run.world, run.armed)
  return run.tray.some((p) => !!p && fitsAnywhere(occ, run.world.w, SHAPE_BY_ID.get(p.id)!.cells))
}

/** No move, no bomb and no question left to earn one with: only the rescue remains. */
export const isStuck = (run: RunState): boolean =>
  !run.inv.length && !run.armed.length && !run.charges && !run.picks && !anyFits(run)

export function settle(run: RunState, events: DigEvent[]): void {
  if (run.status !== 'playing' || run.ask || run.offer || !isStuck(run)) return
  const item = pickItem(run.learn, run.rng)
  run.ask = { mode: 'rescue', left: RESCUE_QUESTIONS, right: 0, item }
  events.push({ e: 'stuck' }, { e: 'asked', item, mode: 'rescue', left: RESCUE_QUESTIONS })
}
