// Độ sâu 1–10 (spec §8): each level keeps the rules below it and adds one. Unlocked by phá đảo.
import type { Perk } from './perks'

export const MAX_DEPTH = 10

export interface DepthRule {
  about: string
  perk?: Perk
  /** Rules that shape the map rather than the run. */
  gen?: { hard?: number; poor?: boolean }
}

export const DEPTH: readonly DepthRule[] = [
  { about: 'Vành đá cứng đến gần hơn.', gen: { hard: 1.5 } },
  { about: 'Ít rương hơn.', perk: { chests: 0.6 } },
  { about: 'Thanh năng lượng đầy chậm hơn 10%.', perk: { cap: 1.1 } },
  { about: 'Bớt một lượt cứu.', perk: { rescues: -1 } },
  { about: 'Xưởng đắt hơn 20%.', perk: { shop: 1.2 } },
  { about: 'Quặng trả ít xu hơn.', perk: { oreCoins: 0.7 } },
  { about: 'Ít mạch quặng hơn.', gen: { poor: true } },
  { about: 'Miếng lớn đến sớm hơn.', perk: { bigEarly: true } },
  { about: 'Bớt thêm một lượt cứu.', perk: { rescues: -1 } },
  { about: 'Bớt một ô bom.', perk: { slots: -1 } },
]
