// Rút thẻ (docs/spec/games.md §2): face-down card odds and their effects. All randomness comes from the caller's rng.

export type CardKind = 'p50' | 'p100' | 'p200' | 'x15' | 'shield' | 'double' | 'curse'

export const TURNS = 10

/** Percent odds; points 55 = 25 + 20 + 10. */
export const CARD_ODDS: readonly (readonly [CardKind, number])[] = [
  ['p50', 25],
  ['p100', 20],
  ['p200', 10],
  ['x15', 10],
  ['shield', 12],
  ['double', 10],
  ['curse', 13],
]

export const CARD_LABEL: Record<CardKind, string> = {
  p50: '+50',
  p100: '+100',
  p200: '+200',
  x15: '×1,5',
  shield: 'Khiên',
  double: 'Nhân đôi',
  curse: 'Thẻ xui',
}

export interface CardState {
  score: number
  /** Blocks the next bad card. */
  shield: boolean
  /** Next drawn card's good effect ×2. */
  double: boolean
}

export const startState = (): CardState => ({ score: 0, shield: false, double: false })

export function drawCard(rnd: () => number): CardKind {
  let r = rnd() * CARD_ODDS.reduce((s, [, w]) => s + w, 0)
  for (const [k, w] of CARD_ODDS) {
    if ((r -= w) < 0) return k
  }
  return 'p50'
}

export const drawThree = (rnd: () => number): [CardKind, CardKind, CardKind] => [drawCard(rnd), drawCard(rnd), drawCard(rnd)]

const POINTS: Partial<Record<CardKind, number>> = { p50: 50, p100: 100, p200: 200 }

/** Apply the picked card. `hinted` halves a points card (the item used Gợi ý). `blocked` = the curse hit the shield. */
export function applyCard(s: CardState, card: CardKind, hinted = false): { state: CardState; delta: number; blocked: boolean } {
  const mult = s.double ? 2 : 1
  const pts = POINTS[card]
  // Nhân đôi is spent by whatever card comes next; only a good effect gets doubled.
  if (pts !== undefined) {
    const gain = Math.floor(pts / (hinted ? 2 : 1)) * mult
    return { state: { ...s, score: s.score + gain, double: false }, delta: gain, blocked: false }
  }
  if (card === 'x15') {
    const gain = Math.floor(s.score * 0.5 * mult)
    return { state: { ...s, score: s.score + gain, double: false }, delta: gain, blocked: false }
  }
  if (card === 'shield') return { state: { ...s, shield: true, double: false }, delta: 0, blocked: false }
  if (card === 'double') return { state: { ...s, double: true }, delta: 0, blocked: false }
  // curse
  if (s.shield) return { state: { ...s, shield: false, double: false }, delta: 0, blocked: true }
  const loss = Math.floor(s.score * 0.15)
  return { state: { ...s, score: s.score - loss, double: false }, delta: -loss, blocked: false }
}
