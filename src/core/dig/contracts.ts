// Việc phụ (spec §8): one per run, picked from three or skipped. Finishing it pays a relic.
import { COINS } from './config'
import { shuffleInPlace } from './rng'
import { gainRelic, pay, randomRelic } from './loot'
import { FLOOR } from './terrain'
import type { DigEvent, RunState } from './types'

export const CONTRACT_IDS = ['corner', 'chests', 'streak', 'line', 'chain', 'ore'] as const
export type ContractId = (typeof CONTRACT_IDS)[number]

export const CONTRACTS: Record<ContractId, { name: string; goal: number }> = {
  corner: { name: 'Đào tới lá cờ', goal: 1 },
  chests: { name: 'Mở 3 rương', goal: 3 },
  streak: { name: 'Trả lời đúng 5 câu liền', goal: 5 },
  line: { name: 'Ăn một hàng dài 6 ô', goal: 1 },
  chain: { name: 'Nổ chuỗi 3 quả bom', goal: 1 },
  ore: { name: 'Phá 10 ô quặng', goal: 10 },
}

export interface Contract {
  id: ContractId
  have: number
  done: boolean
  /** Đào tới lá cờ: the marked cell. */
  at?: number
}

export const offerContracts = (run: RunState): ContractId[] => shuffleInPlace(run.rng, [...CONTRACT_IDS]).slice(0, 3)

/** A diagonal corner far enough to need some digging. */
function corner(run: RunState): number {
  const { w, h } = run.world
  const side = shuffleInPlace(run.rng, [[-1, -1], [1, -1], [-1, 1], [1, 1]])[0]
  const x = Math.round((w - 1) / 2 + side[0] * 6)
  const y = Math.round((h - 1) / 2 + side[1] * 6)
  return y * w + x
}

/** Takes offer `i`, or skips them all with null. */
export function pickContract(run: RunState, i: number | null): DigEvent[] | null {
  if (!run.contracts.length || run.status !== 'playing') return null
  const id = i === null ? null : run.contracts[i]
  if (id === undefined) return null
  run.contracts = []
  if (!id) return []
  run.contract = id === 'corner' ? { id, have: 0, done: false, at: corner(run) } : { id, have: 0, done: false }
  const events: DigEvent[] = [{ e: 'contract', id, have: 0, done: false }]
  // the flag may stand on ground already dug
  if (id === 'corner' && run.world.kind[run.contract.at!] === FLOOR) progress(run, 'corner', 1, events)
  return events
}

/** `have` is the new amount (or a best so far); the reward comes once. */
export function progress(run: RunState, id: ContractId, have: number, events: DigEvent[]): void {
  const c = run.contract
  if (!c || c.id !== id || c.done || have <= c.have) return
  c.have = Math.min(have, CONTRACTS[id].goal)
  c.done = c.have >= CONTRACTS[id].goal
  events.push({ e: 'contract', id, have: c.have, done: c.done })
  if (!c.done) return
  const relic = randomRelic(run)
  if (relic) gainRelic(run, relic, events)
  else pay(run, COINS.contract, 'contract', events)
}

/** Counted contracts move by one. */
export const count = (run: RunState, id: ContractId, events: DigEvent[]): void => progress(run, id, (run.contract?.have ?? 0) + 1, events)
