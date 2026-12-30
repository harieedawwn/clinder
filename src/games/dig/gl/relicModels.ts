// The cổ vật and fossils as small objects, for the HUD, the chests and the turntables of Sổ mỏ.
import * as THREE from 'three'
import type { RelicId } from '../../../core/dig/relics'
import { ammonite } from './finds'
import { ball, box, build, crystal, lathe, part, ring, rock, tube } from './geo'
import { GOLD } from './palette'

const WOOD = '#9a5a34'
const STEEL = '#a9b4c6'
const IRON = '#39405a'
const CREAM = '#fff0d2'
const RED = '#e0503f'
const BLUE = '#4aa0ea'
const GREEN = '#4fbf6a'
const VIOLET = '#9a6ae0'
const COPPER = '#d98d56'
const shiny = { gloss: 1 }
const lamp = { glow: 0.9 }
const facet = { flat: true, gloss: 1 }

type Parts = THREE.BufferGeometry[]

const many = (n: number, f: (k: number, a: number) => THREE.BufferGeometry): Parts => Array.from({ length: n }, (_, k) => f(k, (k / n) * Math.PI * 2))
const orb = (r: number, x: number, y: number, z: number, c: string, look: object = shiny) => part(ball(r, 2).translate(x, y, z), c, look)
const rod = (r: number, h: number, c: string, rz = 0, x = 0, y = 0, z = 0) => part(tube(r, r, h, 10).rotateZ(rz).translate(x, y, z), c, { gloss: 0.4 })
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, ry = 0, rz = 0) => part(box(w, h, d, Math.min(w, h, d) * 0.35, 1).rotateZ(rz).rotateY(ry).translate(x, y, z), c, { gloss: 0.3 })
const hoop = (r: number, t: number, y: number, c: string, tilt = Math.PI / 2) => part(ring(r, t, 36).rotateX(tilt).translate(0, y, 0), c, shiny)

const RELIC_PARTS: Record<RelicId, () => Parts> = {
  // two fuses twisted over one charge
  ngoikep: () => [orb(0.24, 0, 0.24, 0, IRON), rod(0.022, 0.3, CREAM, 0.45, -0.1, 0.56), rod(0.022, 0.3, CREAM, -0.45, 0.1, 0.56), orb(0.055, -0.17, 0.7, 0, '#ffd35a', lamp), orb(0.055, 0.17, 0.7, 0, '#ffd35a', lamp), hoop(0.245, 0.028, 0.24, COPPER)],
  // a cracked stone with water running in the crack
  machngam: () => [part(rock(0.36, 4, 1, 0.14).scale(1.1, 0.8, 1).translate(0, 0.28, 0), '#6c7eae', { flat: true }), ...[[-0.14, 0.53, 0.5], [0.02, 0.58, -0.5], [0.18, 0.52, 0.4]].map(([x, y, a]) => slab(0.2, 0.05, 0.07, x, y, 0.05, '#6ff0f2', a))],
  bando: () => [slab(0.6, 0.04, 0.46, 0, 0.2, 0, '#f2dcae'), part(tube(0.06, 0.06, 0.5, 12).rotateX(Math.PI / 2).translate(-0.3, 0.22, 0), '#d9b87a'), part(tube(0.06, 0.06, 0.5, 12).rotateX(Math.PI / 2).translate(0.3, 0.22, 0), '#d9b87a'), slab(0.2, 0.02, 0.05, 0.08, 0.235, 0.05, RED, 0.8), slab(0.2, 0.02, 0.05, 0.08, 0.236, 0.05, RED, -0.8), orb(0.028, -0.14, 0.23, -0.1, '#3a2a4a'), orb(0.028, -0.04, 0.23, -0.02, '#3a2a4a')],
  // a horseshoe magnet
  namcham: () => [part(new THREE.TorusGeometry(0.24, 0.095, 10, 24, Math.PI).rotateZ(Math.PI).translate(0, 0.42, 0), RED, shiny), rod(0.095, 0.16, RED, 0, -0.24, 0.5), rod(0.095, 0.16, RED, 0, 0.24, 0.5), rod(0.1, 0.12, STEEL, 0, -0.24, 0.63), rod(0.1, 0.12, STEEL, 0, 0.24, 0.63), orb(0.06, 0, 0.6, 0, GOLD)],
  thuocuot: () => [part(lathe([[0.001, 0], [0.24, 0], [0.3, 0.2], [0.27, 0.42], [0.001, 0.42]]).translate(0, 0, 0), WOOD), hoop(0.27, 0.028, 0.1, IRON), hoop(0.3, 0.028, 0.3, IRON), orb(0.08, 0.16, 0.5, 0.06, BLUE), orb(0.05, 0.26, 0.36, 0.14, BLUE), part(crystal(0.055, 0.16).translate(0.16, 0.54, 0.06), BLUE, facet)],
  loilanh: () => [orb(0.19, 0, 0.36, 0, '#2a6ac0'), ...many(6, (_k, a) => part(crystal(0.07, 0.3).rotateZ(-Math.PI / 2).translate(0.15, 0, 0).rotateY(a).translate(0, 0.36, 0), '#bff4ff', { flat: true, gloss: 1, glow: 0.3 })), part(crystal(0.08, 0.3).translate(0, 0.48, 0), '#e6fcff', facet)],
  buatho: () => [slab(0.46, 0.22, 0.22, 0.02, 0.55, 0, STEEL, 0, 0.35), slab(0.08, 0.24, 0.24, -0.18, 0.48, 0, IRON, 0, 0.35), rod(0.05, 0.6, WOOD, 0.35, 0.1, 0.28), hoop(0.06, 0.02, 0.06, COPPER).translate(0.2, 0, 0)],
  sotay: () => [slab(0.46, 0.14, 0.56, 0, 0.12, 0, '#4a3a8a'), slab(0.42, 0.09, 0.52, 0.035, 0.125, 0, CREAM), slab(0.46, 0.035, 0.56, 0, 0.215, 0, '#5a48a8'), slab(0.06, 0.04, 0.58, -0.12, 0.23, 0, GOLD), slab(0.07, 0.02, 0.2, 0.1, 0.235, 0.3, RED)],
  kinhlup: () => [hoop(0.24, 0.05, 0.5, GOLD, 0.35), part(tube(0.22, 0.22, 0.03, 30).rotateX(1.92).translate(0, 0.5, 0), '#bfeaff', { gloss: 1, glow: 0.35 }), rod(0.055, 0.34, WOOD, -0.75, 0.27, 0.2), orb(0.04, -0.08, 0.58, 0.08, '#ffffff', lamp)],
  huvang: () => [part(lathe([[0.001, 0], [0.2, 0], [0.32, 0.18], [0.3, 0.34], [0.18, 0.44], [0.22, 0.52], [0.001, 0.52]]), '#c4683c', { gloss: 0.6 }), hoop(0.31, 0.026, 0.27, GOLD), ...many(5, (k, a) => part(tube(0.1, 0.1, 0.035, 14).rotateX(0.5 * Math.cos(a)).rotateZ(0.5 * Math.sin(a)).translate(Math.cos(a) * 0.1, 0.55 + (k % 2) * 0.05, Math.sin(a) * 0.1), GOLD, shiny))],
  cauvong: () => [...[[0.34, RED], [0.27, GOLD], [0.2, GREEN], [0.13, BLUE]].map(([r, c]) => part(new THREE.TorusGeometry(r as number, 0.035, 8, 28, Math.PI).translate(0, 0.14, 0), c as string, { gloss: 0.6, glow: 0.3 })), ...[-0.24, 0.24].flatMap((x) => [orb(0.11, x, 0.12, 0, '#ffffff', {}), orb(0.08, x * 1.35, 0.1, 0.03, '#ffffff', {}), orb(0.08, x * 0.7, 0.1, 0.02, '#eaf2ff', {})])],
  khuonduc: () => [slab(0.56, 0.1, 0.56, 0, 0.05, 0, IRON), ...[[-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25]].map(([x, z]) => slab(x ? 0.07 : 0.56, 0.18, x ? 0.56 : 0.07, x, 0.19, z, STEEL)), slab(0.3, 0.26, 0.3, 0, 0.36, 0, '#ffb04a', 0.3)],
  daychay: () => [...many(14, (k) => { const a = k * 0.9; const r = 0.3 - k * 0.012; return orb(0.05, Math.cos(a) * r, 0.08 + k * 0.022, Math.sin(a) * r, k % 3 ? CREAM : '#e8c99a', {}) }), orb(0.08, -0.02, 0.46, -0.14, '#ffd35a', lamp), part(crystal(0.05, 0.16).translate(-0.02, 0.5, -0.14), '#ff8a2a', { flat: true, glow: 1 })],
  catlun: () => [part(lathe([[0.001, 0.08], [0.24, 0.1], [0.03, 0.4], [0.24, 0.68], [0.001, 0.7]]), '#e2a04a', { gloss: 0.4 }), slab(0.56, 0.08, 0.56, 0, 0.04, 0, WOOD), slab(0.56, 0.08, 0.56, 0, 0.74, 0, WOOD), ...many(3, (_k, a) => rod(0.028, 0.68, IRON, 0, Math.cos(a) * 0.25, 0.39, Math.sin(a) * 0.25))],
  dalua: () => [part(rock(0.3, 12, 0, 0.2).translate(0, 0.26, 0), '#3a1c2a', { flat: true, gloss: 0.5 }), ...[[0, 0.52, 0, 0.1, 0.28], [0.16, 0.4, 0.14, 0.07, 0.2], [-0.18, 0.4, 0.08, 0.06, 0.18]].map(([x, y, z, r, h]) => part(crystal(r, h).translate(x, y, z), '#ff8a2a', { flat: true, glow: 0.8 }))],
  toong: () => [[0, 0.6], [-0.2, 0.26], [0.2, 0.26]].flatMap(([x, y]) => [part(tube(0.2, 0.2, 0.2, 6).rotateX(Math.PI / 2).translate(x, y, 0), GOLD, facet), part(tube(0.11, 0.11, 0.22, 6).rotateX(Math.PI / 2).translate(x, y, 0), '#a8601c')]),
  laban: () => [part(tube(0.34, 0.36, 0.12, 30).translate(0, 0.06, 0), COPPER, shiny), part(tube(0.28, 0.28, 0.03, 30).translate(0, 0.135, 0), CREAM), part(crystal(0.06, 0.25).rotateX(-Math.PI / 2).translate(0, 0.17, 0).rotateY(0.6), RED, facet), part(crystal(0.06, 0.25).rotateX(Math.PI / 2).translate(0, 0.17, 0).rotateY(0.6), BLUE, facet), orb(0.04, 0, 0.19, 0, GOLD), ...many(4, (_k, a) => orb(0.022, Math.cos(a) * 0.22, 0.155, Math.sin(a) * 0.22, IRON))],
  namsang: () => [rod(0.08, 0.3, CREAM, 0, 0, 0.16), part(ball(0.3, 2).scale(1, 0.65, 1).translate(0, 0.38, 0), '#3fe0d0', { gloss: 0.8, glow: 0.5 }), ...[[-0.13, -0.1], [0.14, 0.02], [-0.02, 0.15]].map(([x, z]) => orb(0.05, x, 0.52, z, '#ffffff', lamp)), rod(0.04, 0.14, CREAM, -0.4, 0.26, 0.08), part(ball(0.1, 1).scale(1, 0.65, 1).translate(0.29, 0.17, 0), '#3fe0d0', lamp)],
  dongho: () => [part(lathe([[0.001, 0.1], [0.2, 0.12], [0.028, 0.4], [0.2, 0.68], [0.001, 0.7]]), '#bfeaff', { gloss: 1, glow: 0.2 }), slab(0.48, 0.09, 0.48, 0, 0.05, 0, GOLD), slab(0.48, 0.09, 0.48, 0, 0.75, 0, GOLD), ...many(4, (_k, a) => rod(0.024, 0.68, GOLD, 0, Math.cos(a + 0.78) * 0.26, 0.4, Math.sin(a + 0.78) * 0.26))],
  mubaoho: () => [part(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.14, 0), '#ffc23a', shiny), part(tube(0.4, 0.4, 0.05, 30).translate(0, 0.14, 0), '#f0a020', shiny), part(tube(0.09, 0.09, 0.08, 18).rotateX(Math.PI / 2).translate(0, 0.28, 0.29), STEEL, shiny), part(tube(0.065, 0.065, 0.09, 18).rotateX(Math.PI / 2).translate(0, 0.28, 0.3), '#fff6c0', lamp), slab(0.09, 0.05, 0.5, 0, 0.44, 0, RED)],
  manhsao: () => [part(new THREE.OctahedronGeometry(0.26, 0).scale(1, 1.35, 0.55).translate(0, 0.42, 0), '#ffe27a', { flat: true, gloss: 1, glow: 0.45 }), part(new THREE.OctahedronGeometry(0.2, 0).scale(1.55, 0.6, 0.5).translate(0, 0.42, 0), GOLD, { flat: true, gloss: 1, glow: 0.3 }), orb(0.035, 0.3, 0.68, 0, '#ffffff', lamp), orb(0.025, -0.32, 0.22, 0.05, '#ffffff', lamp)],
  // a shovel whose handle snapped
  xenggay: () => [slab(0.3, 0.34, 0.07, -0.1, 0.24, 0, STEEL, 0, -0.35), part(new THREE.ConeGeometry(0.17, 0.16, 4).rotateZ(Math.PI - 0.35).scale(1, 1, 0.25).translate(-0.18, 0.02, 0), STEEL, shiny), rod(0.045, 0.28, WOOD, -0.35, 0.01, 0.53), rod(0.045, 0.22, WOOD, 0.9, 0.24, 0.2), part(tube(0.02, 0.02, 0.2, 8).rotateZ(Math.PI / 2).translate(0.34, 0.27, 0), IRON)],
  guong: () => [part(tube(0.27, 0.27, 0.05, 32).rotateX(Math.PI / 2).scale(1, 1.2, 1).translate(0, 0.5, 0), '#cfeeff', { gloss: 1, glow: 0.3 }), part(ring(0.28, 0.05, 36).scale(1, 1.2, 1).translate(0, 0.5, 0), VIOLET, shiny), rod(0.05, 0.16, VIOLET, 0, 0, 0.1), part(tube(0.2, 0.24, 0.06, 20).translate(0, 0.03, 0), VIOLET, shiny), slab(0.06, 0.3, 0.02, -0.07, 0.56, 0.04, '#ffffff', 0, -0.6)],
  hatgiong: () => [part(lathe([[0.001, 0], [0.2, 0.02], [0.27, 0.16], [0.14, 0.3], [0.001, 0.32]]), '#a9674c'), rod(0.028, 0.3, GREEN, 0, 0, 0.44), part(ball(0.12, 2).scale(1.3, 0.35, 0.8).rotateZ(0.5).translate(-0.13, 0.56, 0), GREEN), part(ball(0.12, 2).scale(1.3, 0.35, 0.8).rotateZ(-0.5).translate(0.13, 0.62, 0), '#7fd37a'), part(tube(0.09, 0.09, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0.17, 0.26), GOLD, shiny)],
}

export const FOSSIL_NAMES = ['Ốc cúc', 'Xương đùi', 'Lá dương xỉ', 'Răng cá mập', 'Xương cá', 'Trứng khủng long'] as const

const stone = () => part(tube(0.38, 0.42, 0.08, 22).translate(0, 0.04, 0), '#7a5e54')

const FOSSIL_PARTS: (() => Parts)[] = [
  ammonite,
  () => [stone(), rod(0.06, 0.4, CREAM, Math.PI / 2 - 0.3, 0, 0.14), orb(0.08, -0.2, 0.09, 0.05, CREAM, {}), orb(0.08, -0.18, 0.09, -0.05, CREAM, {}), orb(0.08, 0.2, 0.2, 0.05, CREAM, {}), orb(0.08, 0.17, 0.21, -0.05, CREAM, {})],
  () => [stone(), rod(0.018, 0.56, '#d8c48a', Math.PI / 2, 0, 0.11), ...[-0.18, -0.08, 0.02, 0.12, 0.2].flatMap((x, k) => [1, -1].map((s) => part(ball(0.1 - k * 0.012, 1).scale(0.35, 0.18, 1).rotateY(s * 0.7).translate(x + 0.04, 0.11, s * (0.1 - k * 0.01)), '#e8d8a0')))],
  () => [stone(), part(new THREE.ConeGeometry(0.2, 0.42, 3).scale(1, 1, 0.3).translate(0, 0.34, 0), '#f2ead8', facet), slab(0.34, 0.09, 0.1, 0, 0.12, 0, '#8a6a54')],
  () => [stone(), rod(0.016, 0.5, CREAM, Math.PI / 2, 0, 0.11), ...[-0.12, -0.02, 0.08].map((x, k) => part(ring(0.12 - k * 0.025, 0.013, 16).rotateY(Math.PI / 2).scale(1, 0.2, 1).translate(x, 0.11, 0), CREAM)), part(new THREE.ConeGeometry(0.09, 0.16, 3).rotateZ(Math.PI / 2).scale(1, 0.3, 1).translate(-0.3, 0.11, 0), CREAM, facet), part(new THREE.ConeGeometry(0.08, 0.14, 3).rotateZ(Math.PI / 2).scale(1, 0.3, 1).translate(0.28, 0.11, 0), CREAM, facet)],
  () => [part(ring(0.22, 0.08, 22).rotateX(Math.PI / 2).translate(0, 0.08, 0), '#c9a06a'), part(ball(0.2, 3).scale(1, 1.3, 1).translate(0, 0.34, 0), '#f2e2c0', { gloss: 0.5 }), ...[[0.1, 0.46, 0.14], [-0.13, 0.3, 0.14], [0.05, 0.2, 0.18], [-0.04, 0.55, 0.09]].map(([x, y, z]) => orb(0.032, x, y, z, '#6aa06a', {}))],
]

const cache = new Map<string, THREE.BufferGeometry>()
const cached = (key: string, parts: () => Parts) => cache.get(key) ?? cache.set(key, build(parts())).get(key)!

export const relicGeometry = (id: RelicId): THREE.BufferGeometry => cached(id, RELIC_PARTS[id])
export const fossilGeometry = (k: number): THREE.BufferGeometry => cached(`fossil${k}`, FOSSIL_PARTS[k])

export function disposeRelics(): void {
  for (const g of cache.values()) g.dispose()
  cache.clear()
}
