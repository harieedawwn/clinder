// World colours of Xếp khối, in sRGB. Lit side warm, shaded side cool: the shader multiplies shadows by a violet tint.
// Each mine has its own ground, floor and night; all of them stay night.
import type { BiomeId } from '../../../core/dig/biomes'
import { CORE, DIRT, GRAVEL, HOT, ICE, METAL, MUSH, ORE, SAND, STONE, WALL } from '../../../core/dig/terrain'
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
  [SAND]: { h: 0.5, cap: '#e2a04a', layers: ['#a85c34', '#c47c3c'] },
  [HOT]: { h: 0.68, cap: '#4a2a3a', layers: ['#2a1626', '#c8461f', '#3a1d2e'] },
  [WALL]: { h: 0.9, cap: '#b89a6a', layers: ['#5a4434', '#7a5e44', '#634a38', '#86694b', '#6c533e', '#927250'] },
  [MUSH]: { h: 0.4, cap: '#3f2f6e', layers: ['#2c2050'] },
}

export interface Look {
  /** Ground that differs from GROUND in this mine. */
  ground: Partial<Record<number, { cap: string; layers: string[] }>>
  floor: { base: string; slot: string; line: string }
  bedrock: [string, string, string, string]
  /** The backdrop and the controls around the pit. */
  night: string
  /** What the world far from the pit is multiplied by. */
  far: [number, number, number]
}

export const LOOKS: Record<BiomeId, Look> = {
  doico: {
    ground: {}, night: '#211a36', far: [0.36, 0.37, 0.66],
    floor: { base: '#2b1f3e', slot: '#45315c', line: '#1e152e' }, bedrock: ['#241c40', '#3b2a4e', '#5e3a4c', '#84503f'],
  },
  samac: {
    ground: {
      [DIRT]: { cap: '#eeb053', layers: ['#b0643a'] },
      [GRAVEL]: { cap: '#c9693f', layers: ['#6e2c3a', '#a04a38'] },
      [STONE]: { cap: '#b5584c', layers: ['#5c2440', '#7c3346', '#974248'] },
    },
    night: '#33172a', far: [0.56, 0.33, 0.46],
    floor: { base: '#40202c', slot: '#673342', line: '#2c141f' }, bedrock: ['#3a1830', '#5c2638', '#8a3c38', '#b8643c'],
  },
  bang: {
    ground: {
      [DIRT]: { cap: '#cfe4ff', layers: ['#4a6aa8'] },
      [GRAVEL]: { cap: '#8fb4e8', layers: ['#2c3f7a', '#44619e'] },
      [STONE]: { cap: '#6f92cc', layers: ['#233368', '#304886', '#3f5da0'] },
      [ICE]: { cap: '#4fd6e8', layers: ['#1f6fb4', '#2fa2cc'] },
    },
    night: '#0d1c3c', far: [0.27, 0.42, 0.76],
    floor: { base: '#14284a', slot: '#244470', line: '#0c1b36' }, bedrock: ['#101e44', '#1c3262', '#2c4c86', '#4a74ac'],
  },
  lua: {
    ground: {
      [DIRT]: { cap: '#5c4350', layers: ['#43202a'] },
      [GRAVEL]: { cap: '#7a3a34', layers: ['#2c1220', '#5a2226'] },
      [STONE]: { cap: '#453a52', layers: ['#1d1226', '#2b1a32', '#38233e'] },
      [ORE]: { cap: '#4a2c38', layers: ['#261420', '#ff8a2a', '#3a1c2a'] },
    },
    night: '#270d10', far: [0.62, 0.24, 0.3],
    floor: { base: '#27101a', slot: '#471c26', line: '#190a10' }, bedrock: ['#2a0c14', '#541418', '#8c2a1a', '#d0551e'],
  },
  co: {
    ground: {
      [DIRT]: { cap: '#7c9a48', layers: ['#5e4a32'] },
      [GRAVEL]: { cap: '#8c8a5c', layers: ['#36402e', '#565c3c'] },
      [STONE]: { cap: '#5e8a7c', layers: ['#1f3c3a', '#2c524c', '#3c685e'] },
    },
    night: '#0c241e', far: [0.27, 0.5, 0.45],
    floor: { base: '#16302a', slot: '#2a4a3c', line: '#0e221d' }, bedrock: ['#0f261f', '#1e3a2c', '#47503a', '#7a6a48'],
  },
  nam: {
    ground: {
      [DIRT]: { cap: '#6a48a8', layers: ['#3c2560'] },
      [GRAVEL]: { cap: '#2f8a86', layers: ['#1c2c52', '#245a68'] },
      [STONE]: { cap: '#7a4a98', layers: ['#2a1648', '#44246a', '#5c3282'] },
    },
    night: '#210c36', far: [0.46, 0.26, 0.68],
    floor: { base: '#24103c', slot: '#40205e', line: '#180a2a' }, bedrock: ['#1c0a32', '#331456', '#4e2474', '#2f7a80'],
  },
}

export const GOLD = '#ffbe35'
/** The starting backdrop (CSS and canvas), before a mine is loaded. */
export const NIGHT = LOOKS.doico.night

/** Sand that slid into the pit: ink 7. */
const SAND_TILE: [number, number, number] = [0.86, 0.62, 0.3]

/** Six piece inks (index 1–6 in the world), the same highlighter hues as the rest of the games, plus sand. */
export function tileInks(dark: boolean): [number, number, number][] {
  return [...inkColors(dark).map((k) => k.map((v) => (v / 255) ** 1.06) as [number, number, number]), SAND_TILE]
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
