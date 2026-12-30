// Questions: the burst that spends charges on bomb offers, and the rescue when stuck.
import { areaBonus, COINS, MAX_TIER, RESCUE_BOMB } from './config'
import { settle } from './flow'
import { isComplete, masteredCount, pickItem, recordAnswer } from './learn'
import { makeOffer } from './shop'
import { area } from './terrain'
import type { DigEvent, RunState } from './types'

export const canBurst = (run: RunState): boolean => run.status === 'playing' && !run.ask && !run.offer && run.charges > 0

export const offerTier = (run: RunState, right: number): number => Math.min(MAX_TIER, right + areaBonus(area(run.world)))

/** Open a burst: one question per full charge. */
export function startBurst(run: RunState): DigEvent[] | null {
  if (!canBurst(run)) return null
  const item = pickItem(run.learn, run.rng)
  run.ask = { mode: 'burst', left: run.charges, right: 0, item }
  return [{ e: 'asked', item, mode: 'burst', left: run.charges }]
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
  if (run.streak >= COINS.streakFrom) {
    const amount = Math.min(run.streak, COINS.streakMax)
    run.coins += amount
    run.score += amount
    events.push({ e: 'coins', amount, from: 'streak' })
  }
  if (!run.won && isComplete(run.learn)) {
    run.won = true
    events.push({ e: 'phaDao', mastered: masteredCount(run.learn), total: run.learn.ids.length })
  }

  ask.left--
  if (ask.mode === 'burst') {
    run.charges--
    if (right) ask.right++
    if (!ask.left) {
      run.ask = null
      if (ask.right) {
        run.picks = ask.right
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
