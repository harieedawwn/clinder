// What each explosion is made of. A tier gives the scale; a bomb only writes what makes it different.
import { BOMBS, type BombId } from '../../../core/dig/bombs'
import type { Palette } from './smoke'

export interface Fx {
  /** Choreography (fx/motions.ts). */
  motion: 'burst' | 'drill' | 'void' | 'nuke' | 'lines' | 'strikes' | 'roll' | 'hop' | 'fly' | 'beam' | 'quake' | 'arcs'
  /** Seconds of anticipation: squash, fuse, dimming. */
  windup: number
  /** Real-time milliseconds the world freezes on impact. */
  stop: number
  /** Camera trauma, 0–1. */
  shake: number
  /** Camera pull-back on impact, as a share of the distance. */
  kick: number
  /** Fire puffs, their size in cells and how fast they fly. */
  puffs: number
  puff: number
  spread: number
  /** Seconds the smoke lives. */
  smoke: number
  palette: Palette
  /** Chunks per broken cell and how hard they fly. */
  debris: number
  power: number
  sparks: number
  /** Radius of the shockwave ring, in cells beyond the blast. */
  ring: number
  /** Seconds the break takes to travel one cell. */
  wave: number
  star: number
  /** Light on the ground: colour, and how far past the blast it reaches. */
  light: [number, number, number]
  reach: number
  glow: number
  /** Screen-space ripple strength. */
  ripple: number
  /** Full white frames. */
  flash: number
  tint: string
}

const FIRE: Fx['light'] = [1, 0.74, 0.34]

const TIERS: Record<number, Fx> = {
  1: { motion: 'burst', windup: 0.2, stop: 40, shake: 0.3, kick: 0.015, puffs: 15, puff: 0.52, spread: 4.6, smoke: 0.8, palette: 'fire', debris: 4, power: 2.6, sparks: 12, ring: 0.9, wave: 0.018, star: 1.7, light: FIRE, reach: 1.4, glow: 0, ripple: 0, flash: 0, tint: '#ffb84d' },
  2: { motion: 'burst', windup: 0.24, stop: 55, shake: 0.4, kick: 0.025, puffs: 19, puff: 0.58, spread: 5.4, smoke: 0.9, palette: 'fire', debris: 4, power: 3.1, sparks: 18, ring: 1.3, wave: 0.022, star: 2.1, light: FIRE, reach: 1.8, glow: 0, ripple: 0, flash: 0, tint: '#7fd37a' },
  3: { motion: 'burst', windup: 0.3, stop: 75, shake: 0.55, kick: 0.04, puffs: 24, puff: 0.7, spread: 7, smoke: 1.1, palette: 'fire', debris: 5, power: 3.7, sparks: 30, ring: 1.9, wave: 0.026, star: 2.8, light: FIRE, reach: 2.4, glow: 0.7, ripple: 0, flash: 0.35, tint: '#5aa7f0' },
  4: { motion: 'burst', windup: 0.38, stop: 95, shake: 0.72, kick: 0.06, puffs: 34, puff: 0.84, spread: 9, smoke: 1.4, palette: 'fire', debris: 5, power: 4.4, sparks: 44, ring: 2.6, wave: 0.03, star: 3.6, light: FIRE, reach: 3, glow: 1, ripple: 0.7, flash: 0.6, tint: '#b387f5' },
  5: { motion: 'burst', windup: 0.6, stop: 120, shake: 1, kick: 0.1, puffs: 46, puff: 1, spread: 11, smoke: 2, palette: 'nuke', debris: 4, power: 5.4, sparks: 60, ring: 5, wave: 0.05, star: 5.2, light: [1, 0.86, 0.5], reach: 5, glow: 1, ripple: 1, flash: 1, tint: '#ffc93d' },
}

const WHITE_HOT: Fx['light'] = [0.82, 0.94, 1]
const VIOLET: Fx['light'] = [0.86, 0.56, 1]

const OWN: Partial<Record<BombId, Partial<Fx>>> = {
  phao: { puffs: 12, sparks: 26, spread: 5.4, smoke: 0.6, tint: '#ffd35a' },
  day: { motion: 'lines', wave: 0.045, spread: 3.6, debris: 5, tint: '#ff8a5c' },
  cot: { motion: 'lines', wave: 0.045, spread: 3.6, debris: 5, light: [1, 0.6, 0.4], tint: '#ff6f8a' },
  chuthap: { motion: 'lines', wave: 0.05, star: 2.6, tint: '#7fd37a' },
  cheo: { motion: 'lines', wave: 0.06, palette: 'leaf', light: [0.6, 1, 0.7], tint: '#4fe0b0' },
  chum: { motion: 'strikes', windup: 0.2 },
  hengio: { windup: 0.55, stop: 90, shake: 0.6, puffs: 24, sparks: 32, tint: '#b6f26a' },
  daychuyen: { motion: 'arcs', palette: 'ice', light: WHITE_HOT, tint: '#8fe3f2' },
  tu: { motion: 'arcs', windup: 0.55, light: [1, 0.55, 0.5], tint: '#ff6a5a' },
  nhiet: { windup: 0.4, puffs: 34, smoke: 1.9, spread: 4.6, sparks: 56, light: [1, 0.5, 0.2], reach: 3.4, wave: 0.07, tint: '#ff7a2a' },
  song: { puffs: 10, spread: 9.5, wave: 0.075, ring: 2.8, palette: 'ice', light: WHITE_HOT, ripple: 0.6, tint: '#7fc4ff' },
  lan: { motion: 'roll', palette: 'dust' },
  nay: { motion: 'hop' },
  khoan: { motion: 'drill', windup: 0.18, wave: 0.085, debris: 7, power: 2.6, palette: 'dust', sparks: 10, shake: 0.34 },
  tenlua: { motion: 'fly', windup: 0.3, smoke: 1.7, star: 4.2, tint: '#ff9ad2' },
  hoden: { motion: 'void', windup: 1.0, palette: 'void', light: VIOLET, debris: 4, puffs: 26, tint: '#b387f5' },
  phale: { palette: 'ice', light: WHITE_HOT, sparks: 70, smoke: 0.9, wave: 0.06, tint: '#8fe3f2' },
  muabom: { motion: 'strikes', windup: 0.5, palette: 'fire', tint: '#c9a0ff' },
  tia: { motion: 'beam', windup: 0.7, palette: 'void', light: VIOLET, wave: 0.02, tint: '#e28bff' },
  diachan: { motion: 'quake', windup: 0.55, palette: 'dust', light: [1, 0.8, 0.5], shake: 0.95, debris: 4, power: 3.2, tint: '#d9b06a' },
  hatnhan: { motion: 'nuke', windup: 1.0, puffs: 0 },
  phanvatchat: { motion: 'void', windup: 1.35, palette: 'void', light: [1, 0.5, 0.86], stop: 140, shake: 1, puffs: 54, puff: 1.1, sparks: 80, flash: 1, tint: '#ff7ad9' },
}

export const fxOf = (id: BombId): Fx => ({ ...TIERS[BOMBS[id].tier], ...OWN[id] })
