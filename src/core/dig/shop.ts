// Bomb offers (pick 1 of 3) and the Xưởng, where coins are spent.
import { BOMB_LIST, BOMBS, type BombId } from './bombs'
import { COINS, MAX_BOOST, MAX_LEVEL, MAX_SLOTS, MAX_TIER, PRICE, SLOTS0 } from './config'
import { settle } from './flow'
import { gainRelic, pay } from './loot'
import { mods } from './perks'
import { MAX_RELICS } from './relics'
import { shuffleInPlace } from './rng'
import type { DigEvent, Offer, RunState } from './types'

/** Three different bombs of the tier, topped up from the nearest tiers. `not` = shown before a reroll. */
export function makeOffer(run: RunState, tier: number, not: readonly BombId[] = []): Offer {
  const choices: BombId[] = []
  const near = [tier, tier - 1, tier - 2, tier + 1].filter((t) => t >= 1 && t <= MAX_TIER)
  for (const t of near) {
    const pool = BOMB_LIST.filter((b) => b.tier === t && (b.id !== 'nhanban' || run.lastBomb)).map((b) => b.id)
    shuffleInPlace(run.rng, pool)
    // after a reroll, prefer what was not on the table
    pool.sort((a, b) => Number(not.includes(a)) - Number(not.includes(b)))
    choices.push(...pool.slice(0, 3 - choices.length))
    if (choices.length === 3) break
  }
  return { tier, choices }
}

function nextPick(run: RunState, tier: number, events: DigEvent[]): void {
  run.picks--
  run.offer = run.picks > 0 ? makeOffer(run, tier) : null
  if (run.offer) events.push({ e: 'offer', ...run.offer })
  settle(run, events)
}

/** Take choice `i`. With a full inventory, `replace` says which bomb it throws out. */
export function choose(run: RunState, i: number, replace?: number): DigEvent[] | null {
  const offer = run.offer
  const type = offer?.choices[i]
  if (!offer || !type || run.status !== 'playing') return null
  if (run.inv.length < run.slots) run.inv.push(type)
  else if (replace !== undefined && run.inv[replace]) run.inv[replace] = type
  else return null
  const events: DigEvent[] = [{ e: 'gotBomb', type }]
  nextPick(run, offer.tier, events)
  return events
}

export function skipOffer(run: RunState): DigEvent[] | null {
  if (!run.offer || run.status !== 'playing') return null
  const events: DigEvent[] = []
  pay(run, COINS.skip, 'skip', events)
  nextPick(run, run.offer.tier, events)
  return events
}

export function reroll(run: RunState): DigEvent[] | null {
  if (!run.offer || !run.rerolls || run.status !== 'playing') return null
  run.rerolls--
  run.offer = makeOffer(run, run.offer.tier, run.offer.choices)
  return [{ e: 'offer', ...run.offer }]
}

export type Ware = 'level' | 'slot' | 'reroll' | 'boost' | 'relic'

/** Cost in coins, or null when there is nothing left to buy. */
export function price(run: RunState, what: Ware, type?: BombId): number | null {
  const m = mods(run)
  const cost = (n: number) => Math.round(n * m.shop)
  if (what === 'reroll') return cost(PRICE.reroll)
  // Thủ kho and Độ sâu move the starting number of slots, not the price ladder
  const bought = run.slots - SLOTS0 - m.slots
  if (what === 'slot') return run.slots < MAX_SLOTS + m.slots ? cost(PRICE.slot[Math.min(bought, PRICE.slot.length - 1)]) : null
  if (what === 'boost') return run.boost < MAX_BOOST ? cost(PRICE.boost[run.boost]) : null
  if (what === 'relic') return run.shelf && run.relics.length < MAX_RELICS && !run.relics.includes(run.shelf) ? cost(PRICE.relic) : null
  if (!type) return null
  const level = run.levels[type] ?? 1
  return level < MAX_LEVEL ? cost(BOMBS[type].tier * PRICE.level[level - 1]) : null
}

/** The Xưởng opens at any time; the UI pauses while it is up. */
export function buy(run: RunState, what: Ware, type?: BombId): DigEvent[] | null {
  const cost = price(run, what, type)
  if (cost === null || run.coins < cost || run.status !== 'playing') return null
  run.coins -= cost
  const events: DigEvent[] = [{ e: 'bought', what, type }]
  if (what === 'reroll') run.rerolls++
  else if (what === 'slot') run.slots++
  else if (what === 'boost') run.boost++
  else if (what === 'relic') {
    const id = run.shelf!
    run.shelf = null
    gainRelic(run, id, events)
  } else run.levels[type!] = (run.levels[type!] ?? 1) + 1
  return events
}
