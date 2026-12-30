// Every tunable number of Xếp khối v3 (docs/spec/blocks-v3.md). Playtest tuning edits this file and the bomb data only.

export const WORLD = 40
/** The starting pit is PIT0 × PIT0 cells in the middle of the world. */
export const PIT0 = 2
export const TRAY = 3
export const INKS = 6

export const MAX_CHARGES = 4
/** Energy one charge needs: tiny at the start (2–3 short lines), growing with the line lengths the pit allows. */
export const chargeCap = (area: number): number => Math.round(3 + Math.sqrt(area))
/** Extra energy per level of the Xưởng "Sạc khỏe" upgrade. */
export const BOOST_STEP = 0.2

/** Offer tier = correct answers in the burst + this bonus, capped at 5. */
export const areaBonus = (area: number): number => (area >= 150 ? 2 : area >= 60 ? 1 : 0)
export const MAX_TIER = 5

export const SLOTS0 = 3
export const MAX_SLOTS = 6
export const MAX_LEVEL = 3
export const MAX_BOOST = 3

export const RESCUE_QUESTIONS = 3
/** Rescues per run before Kẻ liều, Mũ bảo hộ and Độ sâu. */
export const RESCUES = 3
/** Kinds of fossil to collect. */
export const FOSSILS = 6
/** Ink of the sand that slides into the pit (Sa mạc). */
export const SAND_INK = 7
export const RESCUE_BOMB = 'tron'
export const TIMER = 3

export const PRICE = {
  /** Upgrade a bomb type to level 2 / 3: tier × this. */
  level: [8, 18],
  slot: [30, 60, 100],
  reroll: 10,
  boost: [25, 50, 90],
  relic: 45,
} as const

export const COINS = {
  ore: 3,
  core: 8,
  /** Rare vein. */
  vein: 10,
  fossil: 5,
  /** A chest with nothing else to give. */
  chest: 15,
  /** Hạt giống sprout. */
  sprout: 2,
  /** Sổ tay: a missed item answered right. */
  notebook: 20,
  /** A finished contract with no relic left. */
  contract: 30,
  /** Hũ vàng, per burst at most. */
  interestMax: 20,
  /** Per cleared line, before multipliers. */
  line: 1,
  /** Skipping a bomb offer. */
  skip: 2,
  /** Correct-answer streaks start paying from this length, at most `streakMax` per answer. */
  streakFrom: 3,
  streakMax: 8,
}

/** Chain multiplier of the i-th bomb (0-based) on coins and energy. */
export const chainMult = (i: number): number => 1 + 0.5 * i

export const MIN_ITEMS = 6
