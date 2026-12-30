// The fixed ten seconds of "Đo máy": a camera move, three lines, a tier 3 blast and the nuke on a board of its own.
import { explode } from '../../core/dig/run'
import { WORLD } from '../../core/dig/config'
import { FLOOR } from '../../core/dig/terrain'
import type { DigEvent, RunState } from '../../core/dig/types'
import type { BombId } from '../../core/dig/bombs'
import { labRun, widen } from './lab'
import type { Stage } from './gl/stage'

const CENTRE = (WORLD / 2) * WORLD + WORLD / 2

export function trialRun(ids: string[]): RunState {
  const run = labRun(ids, 1234)
  widen(run)
  run.contracts = []
  run.world.kind.forEach((k, i) => { if (k === FLOOR && i % 3 === 0) run.world.ink[i] = (i % 6) + 1 })
  return run
}

/** Schedules everything on the stage clock; `done` is called once the smoke has cleared. */
export function playTrial(stage: Stage, run: RunState, play: (events: DigEvent[]) => void, done: () => void): void {
  stage.at(0.1, () => stage.rig.cinema(0.72, 0.8))
  stage.at(1.1, () => stage.rig.cinema(null))
  for (let k = 0; k < 3; k++) {
    const row = (WORLD / 2 - 1 + k) * WORLD
    const cells = Array.from({ length: WORLD }, (_, x) => row + x).filter((i) => stage.terrain.kind[i] === FLOOR)
    stage.at(1.3 + k * 0.6, () => stage.board.place(cells, k + 1))
    stage.at(1.6 + k * 0.6, () => {
      for (const i of cells) run.world.ink[i] = 0
      stage.board.sweep(cells.map((i) => ({ i, ink: k + 1 })), (i) => (i - cells[0]) * 0.032)
    })
  }
  const blast = (type: BombId) => () => {
    Object.assign(run, { armed: [{ type, at: CENTRE, dir: 0 }], status: 'playing', ask: null, offer: null })
    const events = explode(run)
    if (events) play(events)
  }
  stage.at(3.4, blast('hengio'))
  stage.at(5.4, blast('hatnhan'))
  stage.at(10, done)
}
