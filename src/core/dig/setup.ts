// What a run starts with: the three mines and three lối chơi on offer, and "Mỏ hôm nay" (same for everyone, all day).
import { BIOME_IDS, type BiomeId } from './biomes'
import { makeRng, shuffleInPlace } from './rng'
import { STYLE_IDS, type StyleId } from './styles'

export interface Choices {
  biomes: BiomeId[]
  styles: StyleId[]
}

export function rollChoices(seed: number): Choices {
  const rng = makeRng(seed)
  return { biomes: shuffleInPlace(rng, [...BIOME_IDS]).slice(0, 3), styles: shuffleInPlace(rng, [...STYLE_IDS]).slice(0, 3) }
}

export interface Daily {
  day: string
  seed: number
  biome: BiomeId
  style: StyleId
}

/** `day` = local date as YYYY-MM-DD. */
export function daily(day: string): Daily {
  let h = 2166136261
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const { biomes, styles } = rollChoices(h)
  return { day, seed: h | 0, biome: biomes[0], style: styles[0] }
}
