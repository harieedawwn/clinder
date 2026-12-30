// What bends the rules: the lối chơi picked at the start, the relics held, the Độ sâu rules and the mine itself.
// Each is a bag of `Mods`; the engine asks for the sum and never for who gave it.
import type { BiomeId } from './biomes'
import { DEPTH } from './depth'
import { RELICS, type RelicId } from './relics'
import { STYLES, type StyleId } from './styles'

export interface Mods {
  /** × on every coin earned. */
  coins: number
  /** × on coins from ore. */
  oreCoins: number
  /** × on the energy one charge needs. */
  cap: number
  /** × on Xưởng prices. */
  shop: number
  /** × on the chests buried at the start. */
  chests: number
  /** + rescues for the run. */
  rescues: number
  /** + bomb slots. */
  slots: number
  /** + links counted by the chain multiplier. */
  links: number
  /** Placements a timed bomb waits less. */
  timerCut: number
  /** Damage × of a timed bomb that runs out (the largest wins; 2 without any). */
  timedPower: number
  /** + questions in every burst, without spending charges. */
  questions: number
  echo: boolean
  seep: boolean
  reveal: boolean
  hammer: boolean
  notebook: boolean
  loupe: boolean
  interest: boolean
  rainbow: boolean
  mold: boolean
  soften: boolean
  honeycomb: boolean
  coldChain: boolean
  homing: boolean
  bounceUp: boolean
  shovel: boolean
  twin: boolean
  seeds: boolean
  star: boolean
  longLines: boolean
  streakTier: boolean
  extraPick: boolean
  oneRescue: boolean
  /** Big pieces arrive as if the pit were larger. */
  bigEarly: boolean
}

export type Perk = Partial<Mods>

const TIMES = ['coins', 'oreCoins', 'cap', 'shop', 'chests'] as const
const SUMS = ['rescues', 'slots', 'links', 'timerCut', 'questions'] as const

const BASE: Mods = {
  coins: 1, oreCoins: 1, cap: 1, shop: 1, chests: 1, rescues: 0, slots: 0, links: 0, timerCut: 0, timedPower: 2, questions: 0,
  echo: false, seep: false, reveal: false, hammer: false, notebook: false, loupe: false, interest: false, rainbow: false, mold: false,
  soften: false, honeycomb: false, coldChain: false, homing: false, bounceUp: false, shovel: false, twin: false, seeds: false, star: false,
  longLines: false, streakTier: false, extraPick: false, oneRescue: false, bigEarly: false,
}

/** What the mine itself changes. */
// `cap` here only levels the pace of questions between mines (soak: within ±20% of Đồi cỏ)
export const BIOME_PERKS: Partial<Record<BiomeId, Perk>> = { samac: { chests: 2, cap: 1.12 }, lua: { oreCoins: 2, cap: 1.08 }, co: { cap: 1.1 } }

export function combine(perks: readonly (Perk | undefined)[]): Mods {
  const out = { ...BASE }
  for (const p of perks) {
    if (!p) continue
    for (const [k, v] of Object.entries(p) as [keyof Mods, number | boolean][]) {
      const bag = out as unknown as Record<string, number | boolean>
      if ((TIMES as readonly string[]).includes(k)) bag[k] = (bag[k] as number) * (v as number)
      else if ((SUMS as readonly string[]).includes(k)) bag[k] = (bag[k] as number) + (v as number)
      else if (k === 'timedPower') out.timedPower = Math.max(out.timedPower, v as number)
      else bag[k] = bag[k] || v
    }
  }
  return out
}

export interface Holder {
  biome: BiomeId
  style: StyleId | null
  depth: number
  relics: readonly RelicId[]
}

export const mods = (run: Holder): Mods =>
  combine([
    BIOME_PERKS[run.biome],
    run.style ? STYLES[run.style].perk : undefined,
    ...DEPTH.slice(0, run.depth).map((d) => d.perk),
    ...run.relics.map((id) => RELICS[id].perk),
  ])
