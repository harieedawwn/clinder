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
  [DIRT]: { h: 0.46, cap: '#45a062', layers: ['#94523a'] },
  [GRAVEL]: { h: 0.56, cap: '#a9674c', layers: ['#5f3040', '#85493f'] },
  [STONE]: { h: 0.66, cap: '#6c7eae', layers: ['#3d3c6b', '#4f5689', '#5f6d9c'] },
  [ORE]: { h: 0.66, cap: '#565794', layers: ['#35305f', '#c98a2e', '#474580'] },
  [ICE]: { h: 0.58, cap: '#5cc4de', layers: ['#2b66ad', '#3f97cb'] },
  [METAL]: { h: 0.78, cap: '#47578a', layers: ['#262a50', '#a9573c', '#333d6b', '#b8743f', '#3c4a7a'] },
  [CORE]: { h: 0.92, cap: '#7146c8', layers: ['#1f1747', '#36207a', '#5b2f98', '#33227a', '#6a3aae', '#40298a', '#7a45bb', '#6b41c0'] },
}

export const FLOOR_COL = { base: '#2b1f3e', slot: '#45315c', line: '#1e152e' }
export const BEDROCK = ['#241c40', '#3b2a4e', '#5e3a4c', '#84503f']
export const GOLD = '#ffbe35'
/** The game's own backdrop, in every app theme: dark, so the pit is the lit stage. */
export const NIGHT = '#211a36'

/** Six piece inks (index 1–6 in the world), the same highlighter hues as the rest of the games, a touch deeper for 3D. */
export function tileInks(dark: boolean): [number, number, number][] {
  return inkColors(dark).map((k) => k.map((v) => (v / 255) ** 1.06) as [number, number, number])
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

export const mood = (dark: boolean): Mood => ({ shade: [0.56, 0.47, 0.8], warm: [0.09, 0.055, 0], gain: dark ? 0.92 : 1, ground: 0.55 })
