// The small things that lie on the soft ground of each mine, two or three per mine: what tells them apart at a glance.
// Each stands on y = 0 inside one cell; the terrain and the mine thumbnails use the same ones.
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import { ball, box, crystal, lathe, part, rock, tube } from './geo'
import { GOLD } from './palette'

export type Variant = 1 | 2 | 3

/** A round clump of three leaves-balls. */
function cushion(x: number, z: number, tones: string[], s = 1): THREE.BufferGeometry[] {
  return [0, 1, 2].map((k) => {
    const r = [0.16, 0.12, 0.09][k] * s
    return part(ball(r, 2).scale(1, 0.72, 1).translate(x + [0, 0.14, -0.1][k] * s, r * 0.28, z + [0, 0.05, 0.11][k] * s), tones[k])
  })
}

function mushroom(x: number, z: number, h: number, r: number, cap: string, dot: string, glow = 0): THREE.BufferGeometry[] {
  const out = [
    part(tube(r * 0.36, r * 0.46, h, 10).translate(x, h / 2, z), '#fff0dc'),
    part(ball(r, 2).scale(1, 0.68, 1).translate(x, h + r * 0.14, z), cap, { gloss: 0.6, glow }),
  ]
  for (const [dx, dz] of [[-0.35, -0.3], [0.45, 0.1], [-0.05, 0.5]]) out.push(part(ball(r * 0.2, 1).translate(x + dx * r, h + r * 0.74, z + dz * r), dot, { glow }))
  return out
}

const MEADOW = ['#6cc06b', '#5bb265', '#82d077']

function meadow(v: Variant): THREE.BufferGeometry[] {
  const out = cushion([0.14, -0.12, -0.1][v - 1], [-0.14, -0.08, -0.14][v - 1], MEADOW)
  if (v === 2) {
    for (let k = 0; k < 5; k++) out.push(part(ball(0.052, 1).scale(1, 0.55, 1).translate(-0.2 + Math.cos(k * 1.257) * 0.066, 0.1, 0.22 + Math.sin(k * 1.257) * 0.066), '#ffe9f1'))
    out.push(part(ball(0.042, 1).translate(-0.2, 0.12, 0.22), GOLD))
  }
  if (v === 3) out.push(...mushroom(0.22, 0.2, 0.13, 0.11, '#e8574f', '#fff0dc'))
  return out
}

function desert(v: Variant): THREE.BufferGeometry[] {
  const green = '#3f9a6a'
  if (v === 2) {
    // a cactus with one arm, taller than anything else in the sand
    return [
      part(tube(0.085, 0.1, 0.46, 9).translate(0.05, 0.23, 0), green, { flat: true }),
      part(ball(0.085, 1).translate(0.05, 0.46, 0), green, { flat: true }),
      part(tube(0.048, 0.048, 0.17, 8).rotateZ(Math.PI / 2).translate(-0.07, 0.2, 0), green, { flat: true }),
      part(tube(0.048, 0.048, 0.18, 8).translate(-0.15, 0.28, 0), green, { flat: true }),
      part(ball(0.048, 1).translate(-0.15, 0.37, 0), green, { flat: true }),
      part(ball(0.045, 1).translate(0.05, 0.54, 0), '#ff6f8a'),
    ]
  }
  if (v === 3) {
    // old bones
    const out = [part(tube(0.028, 0.028, 0.36, 8).rotateZ(Math.PI / 2).rotateY(0.6).translate(0.04, 0.035, 0.14), '#fff0d2')]
    for (const [x, z] of [[0.2, 0.02], [0.18, 0.08], [-0.12, 0.2], [-0.1, 0.27]]) out.push(part(ball(0.045, 1).translate(x, 0.04, z), '#fff0d2'))
    out.push(part(ball(0.1, 2).scale(1, 0.75, 0.9).translate(-0.17, 0.05, -0.17), '#ffe6bd'))
    return out
  }
  // ripples the wind left
  return [0, 1, 2].map((k) => part(box(0.5 - k * 0.1, 0.03, 0.05, 0.014, 1).rotateY(0.25).translate(-0.04 + k * 0.05, 0.008, -0.18 + k * 0.18), '#ffc66a'))
}

function snowfield(v: Variant): THREE.BufferGeometry[] {
  if (v === 2) {
    const out = [part(tube(0.04, 0.05, 0.1, 8).translate(0, 0.05, 0), '#5a3c34')]
    for (let k = 0; k < 3; k++) {
      const r = 0.22 - k * 0.055
      out.push(part(new THREE.ConeGeometry(r, 0.2, 9).translate(0, 0.17 + k * 0.115, 0), '#1f6a6a', { flat: true }))
      out.push(part(new THREE.ConeGeometry(r * 0.55, 0.09, 9).translate(0, 0.225 + k * 0.115, 0), '#f2fbff', { flat: true }))
    }
    return out
  }
  if (v === 3) return [0, 1, 2].map((k) => part(crystal(0.07 - k * 0.012, 0.3 - k * 0.07).rotateZ((k - 1) * 0.4).translate((k - 1) * 0.13, 0, 0.08), ['#8fe3f2', '#d9f8ff', '#5ad0ee'][k], { flat: true, gloss: 1, glow: 0.15 }))
  return cushion(-0.08, 0.06, ['#eef8ff', '#d4ecff', '#ffffff'], 1.05)
}

function volcano(v: Variant): THREE.BufferGeometry[] {
  if (v === 2) return [0, 1, 2].map((k) => part(crystal(0.085 - k * 0.018, 0.36 - k * 0.09).rotateZ((k - 1) * 0.45).translate((k - 1) * 0.14, 0, -0.04), ['#1c1228', '#3a2448', '#2a1a38'][k], { flat: true, gloss: 1 }))
  if (v === 3) {
    // a burnt stump with embers in it
    return [
      part(tube(0.11, 0.15, 0.2, 8).translate(0, 0.1, 0), '#2a1a20', { flat: true }),
      part(tube(0.085, 0.085, 0.015, 8).translate(0, 0.205, 0), '#ff7a2a', { glow: 0.9 }),
      part(tube(0.03, 0.04, 0.14, 6).rotateZ(-0.9).translate(0.14, 0.16, 0), '#2a1a20'),
    ]
  }
  // glowing cracks
  return [[-0.1, -0.08, 0.5], [0.1, 0.04, -0.4], [0.02, 0.18, 0.9]].map(([x, z, a]) => part(box(0.27, 0.02, 0.036, 0.009, 1).rotateY(a).translate(x, 0.006, z), '#ff8a2a', { glow: 1 }))
}

function ruins(v: Variant): THREE.BufferGeometry[] {
  if (v === 2) {
    // a broken column
    return [
      part(box(0.3, 0.07, 0.3, 0.02, 1).translate(0, 0.035, 0), '#c9ac7a'),
      part(tube(0.1, 0.11, 0.3, 10).translate(0, 0.21, 0), '#dcc08c', { flat: true }),
      part(rock(0.1, 9, 0, 0.3).scale(1, 0.5, 1).translate(0, 0.37, 0), '#dcc08c', { flat: true }),
      part(tube(0.085, 0.085, 0.16, 10).rotateZ(1.5).rotateY(0.7).translate(0.21, 0.08, 0.16), '#b89a6a', { flat: true }),
    ]
  }
  if (v === 3) {
    const urn = lathe([[0.001, 0], [0.07, 0], [0.13, 0.09], [0.12, 0.17], [0.06, 0.22], [0.085, 0.27], [0.001, 0.27]], 16)
    return [part(urn.translate(0.1, 0, 0.06), '#c4683c', { gloss: 0.5 }), part(tube(0.128, 0.128, 0.025, 16).translate(0.1, 0.12, 0.06), GOLD, { gloss: 1 }), ...cushion(-0.17, -0.1, ['#5a8a3a', '#4c7a34', '#6e9c48'], 0.8)]
  }
  return cushion(0.06, -0.04, ['#8cb04e', '#769c40', '#a2c060'])
}

function fungi(v: Variant): THREE.BufferGeometry[] {
  if (v === 1) return [...mushroom(-0.12, -0.08, 0.2, 0.12, '#47e0c8', '#f2fffb', 0.55), ...mushroom(0.13, 0.1, 0.1, 0.08, '#47e0c8', '#f2fffb', 0.55)]
  if (v === 2) return mushroom(0.04, 0, 0.26, 0.17, '#ff6ad0', '#fff0fb', 0.35)
  // ferns
  return [0, 1, 2, 3, 4].map((k) => part(box(0.26, 0.025, 0.075, 0.012, 1).translate(0.13, 0, 0).rotateZ(0.55).rotateY(k * 1.26).translate(0, 0.01, 0), k % 2 ? '#2fae8a' : '#3fc49a'))
}

const PROPS: Record<BiomeId, (v: Variant) => THREE.BufferGeometry[]> = { doico: meadow, samac: desert, bang: snowfield, lua: volcano, co: ruins, nam: fungi }

export const props = (biome: BiomeId, v: Variant): THREE.BufferGeometry[] => PROPS[biome](v)
