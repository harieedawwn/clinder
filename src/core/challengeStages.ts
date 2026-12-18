// Ba chặng (docs/spec/games.md §2): scoring for the three stages and the end rating.

export const WARMUP_SECONDS = 45
export const WARMUP_SECONDS_SHORT = 30
export const SPEED_ITEMS = 4
export const SPEED_SECONDS = 15
export const FINAL_ITEMS = 3
export const STAKES = [10, 20, 30] as const

/** Làm nóng: +10 per correct answer, +5 per step of streak (cap +30). `streak` is the streak before this answer. */
export function warmupStep(streak: number, ok: boolean): { points: number; streak: number } {
  if (!ok) return { points: 0, streak: 0 }
  const next = streak + 1
  return { points: 10 + Math.min(30, 5 * streak), streak: next }
}

/** Tăng tốc: 20 + remaining whole seconds × 2 when correct. */
export const speedPoints = (ok: boolean, remainingMs: number): number => (ok ? 20 + Math.floor(Math.max(0, remainingMs) / 1000) * 2 : 0)

/** Về đích: correct = +stake (×2 with Cược đôi); wrong = 0, or −half the stake with Cược đôi. */
export function finalPoints(stake: number, ok: boolean, double: boolean): number {
  if (ok) return double ? stake * 2 : stake
  return double ? -Math.floor(stake / 2) : 0
}

export type Rating = 'Đạt' | 'Khá' | 'Tốt'

/** A careful perfect run scores 500+ (Tốt); about half right lands ~250–300 (Khá/Đạt edge). */
export const RATING_AT = { good: 450, fair: 250 } as const

export function rate(total: number): Rating {
  return total >= RATING_AT.good ? 'Tốt' : total >= RATING_AT.fair ? 'Khá' : 'Đạt'
}
