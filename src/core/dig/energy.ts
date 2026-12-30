// The energy bar: up to 4 charges, each one question in the next burst.
import { BOOST_STEP, chargeCap, MAX_CHARGES } from './config'
import { mods } from './perks'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

/** Energy one charge needs in this run. */
export const capOf = (run: RunState): number => Math.round(chargeCap(area(run.world)) * mods(run).cap)

export function gainEnergy(run: RunState, amount: number, events: DigEvent[]): void {
  if (run.charges >= MAX_CHARGES) return
  run.energy += Math.round(amount * (1 + BOOST_STEP * run.boost))
  const cap = capOf(run)
  while (run.energy >= cap && run.charges < MAX_CHARGES) {
    run.energy -= cap
    run.charges++
    events.push({ e: 'charged', charges: run.charges, full: run.charges === MAX_CHARGES })
  }
  if (run.charges === MAX_CHARGES) run.energy = 0
}
