// The energy bar: up to 4 charges, each one question in the next burst.
import { BOOST_STEP, chargeCap, MAX_CHARGES } from './config'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export function gainEnergy(run: RunState, amount: number, events: DigEvent[]): void {
  if (run.charges >= MAX_CHARGES) return
  run.energy += Math.round(amount * (1 + BOOST_STEP * run.boost))
  const cap = chargeCap(area(run.world))
  while (run.energy >= cap && run.charges < MAX_CHARGES) {
    run.energy -= cap
    run.charges++
    events.push({ e: 'charged', charges: run.charges, full: run.charges === MAX_CHARGES })
  }
  if (run.charges === MAX_CHARGES) run.energy = 0
}
