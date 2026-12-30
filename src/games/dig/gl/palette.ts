// World colours of Xếp khối, in sRGB. Lit side warm, shaded side cool: the shader multiplies shadows by a violet tint.
import { CORE, DIRT, GRAVEL, ICE, METAL, ORE, STONE } from '../../../core/dig/terrain'
import { inkColors } from './inks'

export interface Ground {
  /** Column height above the pit floor, in cells. */
  h: number
  /** Top surface while the cell is whole; it drips a little over the sides. */
  cap: string
  /** Strata from the bottom up, one per layer. */
  layers: string[]
}

export const GROUND: Record<number, Ground> = {
  [DIRT]: { h: 0.4, cap: '#86b765', layers: ['#b67c4c'] },
  [GRAVEL]: { h: 0.52, cap: '#cdb48c', layers: ['#94714f', '#b59468'] },
  [STONE]: { h: 0.64, cap: '#aab6c6', layers: ['#6d7090', '#8a92ab', '#9ba7ba'] },
  [ORE]: { h: 0.64, cap: '#8f96b0', layers: ['#5f6286', '#c99a45', '#7d84a2'] },
  [ICE]: { h: 0.56, cap: '#b4e0ee', layers: ['#5a9fce', '#86c8e4'] },
  [METAL]: { h: 0.76, cap: '#7988a8', layers: ['#3c4562', '#b9704c', '#4b5677', '#c08a5a', '#5f6d8f'] },
  [CORE]: { h: 0.9, cap: '#8566cf', layers: ['#2b2354', '#3b2c70', '#553a8f', '#3f3079', '#6b49ab', '#4a3888', '#7a57bd', '#8d6bd0'] },
}

export const FLOOR_COL = { base: '#6b4f49', slot: '#7e6058', line: '#5a403f' }
export const BEDROCK = ['#4b3b52', '#66504f', '#8a6852', '#a57a54']
export const GOLD = '#f6c044'

/** Six piece inks (index 1–6 in the world), the same highlighter hues as the rest of the games, a touch deeper for 3D. */
export function tileInks(dark: boolean): [number, number, number][] {
  return inkColors(dark).map((k) => k.map((v) => (v / 255) ** 1.12) as [number, number, number])
}

export interface Mood {
  /** What the shadow side is multiplied by. */
  shade: [number, number, number]
  /** Added on the brightest band. */
  warm: [number, number, number]
  /** Overall exposure. */
  gain: number
  /** Opacity of the island's shadow on the page. */
  ground: number
}

export const mood = (dark: boolean): Mood =>
  dark
    ? { shade: [0.5, 0.5, 0.78], warm: [0.03, 0.025, 0], gain: 0.86, ground: 0.5 }
    : { shade: [0.64, 0.6, 0.84], warm: [0.075, 0.055, 0.01], gain: 1, ground: 0.22 }
