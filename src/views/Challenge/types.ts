import type { DrawItem } from '../../core/challenge'

export interface Answered {
  itemId: string
  ok: boolean
}

/** Props every game takes; the host passes the item pool that game may draw from. */
export interface GameProps {
  items: DrawItem[]
  results: Record<string, number>
  seed: number
  known: ReadonlySet<string>
  /** `value` = score, `extra` = one more line for the result card (rating, helps). */
  onend: (value: number, answers: Answered[], extra?: string) => void
}
