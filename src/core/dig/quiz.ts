// Questions: the burst that spends charges on bomb offers, and the rescue when stuck.
import { areaBonus, COINS, MAX_TIER, RESCUE_BOMB } from './config'
import { progress } from './contracts'
import { settle } from './flow'
import { isComplete, masteredCount, pickItem, recordAnswer } from './learn'
import { pay, randomRelic } from './loot'
import { mods } from './perks'
import { next } from './rng'
import { makeOffer } from './shop'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export const canBurst = (run: RunState): boolean => run.status === 'playing' && !run.ask && !run.offer && run.charges > 0

export function offerTier(run: RunState, right: number): number {
  const m = mods(run)
  // Pháo thủ: a burst that ends on two right answers in a row offers a tier up
  let tier = right + areaBonus(area(run.world)) + (m.streakTier && run.streak >= 2 ? 1 : 0)
  if (m.star && tier === MAX_TIER - 1) tier++
  return Math.min(MAX_TIER, tier)
}

/** Open a burst: one question per full charge. */
export function startBurst(run: RunState): DigEvent[] | null {
  if (!canBurst(run)) return null
  const m = mods(run)
  const events: DigEvent[] = []
  if (m.interest) pay(run, Math.min(COINS.interestMax, Math.floor(run.coins / 10)), 'interest', events)
  // now and then a relic turns up on the Xưởng shelf
  if (!run.shelf && next(run.rng) < 0.12) run.shelf = randomRelic(run)
  const item = pickItem(run.learn, run.rng)
  const left = run.charges + m.questions
  run.ask = { mode: 'burst', left, right: 0, item }
  events.push({ e: 'asked', item, mode: 'burst', left })
  return events
}

/** `score` is gradeItem()'s 0..1; only full credit is right. The UI feeds 'answered' into the set's progress. */
export function answer(run: RunState, score: number, hinted = false): DigEvent[] | null {
  const ask = run.ask
  if (!ask || run.status !== 'playing') return null
  const right = score >= 1
  const events: DigEvent[] = [{ e: 'answered', item: ask.item, score, right, mode: ask.mode }]
  recordAnswer(run.learn, run.rng, ask.item, right, hinted)
  run.stats.questions++
  run.streak = right ? run.streak + 1 : 0
  run.stats.bestStreak = Math.max(run.stats.bestStreak, run.streak)
  if (run.streak >= COINS.streakFrom) run.score += pay(run, Math.min(run.streak, COINS.streakMax), 'streak', events)
  progress(run, 'streak', run.streak, events)
  const m = mods(run)
  // Sổ tay: a missed item comes back sooner and pays once when answered right
  if (m.notebook) {
    const owed = run.owed.includes(ask.item)
    if (!right) {
      run.learn.mem[ask.item].due--
      if (!owed) run.owed.push(ask.item)
    } else if (owed) {
      run.owed = run.owed.filter((id) => id !== ask.item)
      pay(run, COINS.notebook, 'notebook', events)
    }
  }
  if (ask.mode === 'burst' && m.extraPick && right && run.streak % 3 === 0) ask.bonus = (ask.bonus ?? 0) + 1
  if (!run.won && isComplete(run.learn)) {
    run.won = true
    events.push({ e: 'phaDao', mastered: masteredCount(run.learn), total: run.learn.ids.length })
  }

  ask.left--
  if (ask.mode === 'burst') {
    // Đồng hồ cát's extra question costs no charge
    if (run.charges > ask.left) run.charges--
    if (right) ask.right++
    if (!ask.left) {
      run.ask = null
      if (ask.right) {
        run.picks = ask.right + (ask.bonus ?? 0)
        run.offer = makeOffer(run, offerTier(run, ask.right))
        events.push({ e: 'offer', ...run.offer })
      }
    }
  } else if (right) {
    run.ask = null
    run.inv.push(RESCUE_BOMB)
    run.rescued = true
    events.push({ e: 'rescued', type: RESCUE_BOMB }, { e: 'gotBomb', type: RESCUE_BOMB })
  } else if (!ask.left) {
    run.ask = null
    run.status = 'over'
    events.push({ e: 'over' })
  }

  if (run.ask) {
    ask.item = pickItem(run.learn, run.rng, run.learn.recent.slice(-3))
    events.push({ e: 'asked', item: ask.item, mode: ask.mode, left: ask.left })
  }
  settle(run, events)
  return events
}
