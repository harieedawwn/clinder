// One column shape per terrain kind: a rounded block plus the small things that lie on it. Heights are relative to the
// column's top, which the vertex shader places, so peeling a layer never distorts the bevels.
import * as THREE from 'three'
import { CORE, DIRT, GRAVEL, ICE, METAL, ORE, STONE } from '../../../core/dig/terrain'
import { ball, box, build, crystal, part, rand, rock, tube } from './geo'
import { GOLD } from './palette'

/** Which vertices show: the block itself, things that go with the first layer, things that stay to the end. */
export const PART = { block: 0, loose: 1, fixed: 2 } as const

/** aTag = (part, variant 0 = always / 1–3 = only on cells of that variant, 1 when the vertex hangs from the top). */
function tag(g: THREE.BufferGeometry, kind: number, variant = 0): THREE.BufferGeometry {
  const n = g.attributes.position.count
  const t = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) t.set([kind, variant, 1], i * 3)
  g.setAttribute('aTag', new THREE.BufferAttribute(t, 3))
  return g
}

/** The block: vertical sides from the floor, a soft bevel, a flat top. Open at the bottom. */
function block(half: number, corner: number, bevel: number): THREE.BufferGeometry {
  const ringPts: [number, number, number, number][] = []
  const SEG = 3
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (half - corner)
    const cz = (q < 2 ? 1 : -1) * (half - corner)
    for (let s = 0; s <= SEG; s++) {
      const a = (q + s / SEG) * (Math.PI / 2)
      ringPts.push([cx, cz, Math.cos(a), Math.sin(a)])
    }
  }
  // [inset from the corner arc, y from the top, normal tilt, hangs from the top]
  const rows: [number, number, number, number][] = [[0, 0, 0, 0], [0, -bevel, 0, 1], [bevel * 0.3, -bevel * 0.3, Math.PI / 4, 1], [bevel, 0, Math.PI / 2, 1]]
  const pos: number[] = []
  const nor: number[] = []
  const tags: number[] = []
  const vert = (row: number, k: number) => {
    const [cx, cz, nx, nz] = ringPts[k % ringPts.length]
    const [inset, y, tilt, hang] = rows[row]
    pos.push(cx + nx * (corner - inset), y, cz + nz * (corner - inset))
    nor.push(nx * Math.cos(tilt), Math.sin(tilt), nz * Math.cos(tilt))
    tags.push(PART.block, 0, hang)
  }
  const n = ringPts.length
  for (let r = 0; r < rows.length - 1; r++)
    for (let k = 0; k < n; k++) {
      vert(r, k); vert(r + 1, k); vert(r, k + 1)
      vert(r, k + 1); vert(r + 1, k); vert(r + 1, k + 1)
    }
  for (let k = 0; k < n; k++) {
    pos.push(0, 0, 0); nor.push(0, 1, 0); tags.push(PART.block, 0, 1)
    vert(3, k + 1); vert(3, k)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  const out = part(g, '#ffffff')
  out.setAttribute('aTag', new THREE.Float32BufferAttribute(tags, 3))
  return out
}

const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
  g.rotateY(ry).rotateX(rx).rotateZ(rz).translate(x, y, z)
  return g
}

function details(kind: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = []
  const rnd = rand(kind * 977 + 5)
  const spot = (r: number): [number, number] => [(rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r]
  if (kind === DIRT) {
    for (let v = 1; v <= 3; v++) {
      for (let t = 0; t < 2; t++) {
        const [x, z] = spot(0.28)
        for (let b = 0; b < 4; b++) {
          const blade = tube(0.004, 0.028, 0.13 + rnd() * 0.07, 4).translate(0, 0.06, 0)
          out.push(tag(part(put(blade, x + (b - 1.5) * 0.04, 0, z + (rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.7, (1.5 - b) * 0.24), b % 2 ? '#6fa353' : '#a2cc78', { flat: true }), PART.loose, v))
        }
      }
    }
    // a daisy on one variant, a pebble on another
    const [x, z] = spot(0.2)
    for (let k = 0; k < 5; k++) out.push(tag(part(ball(0.036, 1).scale(1, 0.5, 1).translate(x + Math.cos(k * 1.257) * 0.05, 0.07, z + Math.sin(k * 1.257) * 0.05), '#fff6ec'), PART.loose, 2))
    out.push(tag(part(ball(0.03, 1).translate(x, 0.085, z), GOLD), PART.loose, 2))
    out.push(tag(part(rock(0.09, 4).scale(1, 0.6, 1).translate(-0.18, 0.02, 0.2), '#c9b48f', { flat: true }), PART.loose, 3))
  } else if (kind === GRAVEL) {
    const tones = ['#efe0c0', '#a88f70', '#c7b18c', '#8d8a8f', '#dcc8a2']
    for (let v = 0; v <= 3; v++) {
      for (let k = 0; k < 5; k++) {
        const [x, z] = spot(0.33)
        const r = 0.055 + rnd() * 0.065
        out.push(tag(part(rock(r, v * 10 + k + 1, 1, 0.1).scale(1, 0.62, 1).translate(x, r * 0.1, z), tones[(v + k) % 5]), PART.loose, v))
      }
    }
  } else if (kind === STONE) {
    for (let v = 1; v <= 3; v++) {
      for (let k = 0; k < 2; k++) {
        const [x, z] = spot(0.2)
        const r = k ? 0.12 : 0.21
        out.push(tag(part(rock(r, v * 7 + k, 0, 0.2).scale(1.15, 0.55, 0.95).translate(x, 0, z), k ? '#8f9ab0' : '#b9c4d2', { flat: true }), PART.loose, v))
      }
    }
  } else if (kind === ORE) {
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4
      const r = [0.15, 0.11, 0.09, 0.12, 0.08][k]
      out.push(tag(part(rock(r, 40 + k, 0, 0.18).scale(1, 0.85, 1).translate(Math.cos(a) * 0.23 * (k ? 1 : 0.2), 0.01, Math.sin(a) * 0.25 * (k ? 1 : 0.2)), k % 2 ? '#ffd873' : GOLD, { flat: true, gloss: 1 }), PART.fixed))
    }
    // veins showing on all four walls
    for (let q = 0; q < 4; q++) for (let k = 0; k < 2; k++) out.push(tag(part(rock(0.075, 60 + q * 2 + k, 0).translate(k ? 0.2 : -0.17, k ? -0.16 : -0.1, 0.46).rotateY((q * Math.PI) / 2), GOLD, { flat: true, gloss: 1 }), PART.fixed))
  } else if (kind === ICE) {
    for (let v = 1; v <= 3; v++) for (let k = 0; k < 3; k++) {
      const [x, z] = spot(0.25)
      out.push(tag(part(put(crystal(0.07 + rnd() * 0.04, 0.2 + rnd() * 0.16), x, -0.02, z, rnd() * 3, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9), k ? '#d3f1f8' : '#f4fdff', { flat: true, gloss: 1 }), PART.loose, v))
    }
  } else if (kind === METAL) {
    out.push(tag(part(box(0.66, 0.08, 0.66, 0.035, 1), '#8d9cbc', { gloss: 0.6 }), PART.loose))
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(tag(part(ball(0.045, 1).scale(1, 0.7, 1).translate(x * 0.25, 0.045, z * 0.25), '#cfd8e8', { gloss: 1 }), PART.loose))
    out.push(tag(part(box(0.34, 0.03, 0.07, 0.012, 1).rotateY(0.785).translate(0, 0.05, 0), '#5a6788'), PART.loose, 1))
    out.push(tag(part(tube(0.11, 0.11, 0.05, 6).translate(0, 0.055, 0), '#c08a5a', { gloss: 0.5 }), PART.loose, 2))
  } else if (kind === CORE) {
    const tones = ['#c9a6ff', '#8fe3f2', '#a981ee', '#f0b7f4']
    for (let v = 0; v <= 3; v++) for (let k = 0; k < (v ? 2 : 3); k++) {
      const a = v * 1.6 + k * 2.1
      const tall = v ? 0.24 + rnd() * 0.12 : 0.34 - k * 0.07
      const d = v ? 0.27 : k * 0.13
      out.push(tag(part(put(crystal(0.07 + tall * 0.13, tall), Math.cos(a) * d, -0.03, Math.sin(a) * d, a, Math.sin(a) * 0.5 * d * 2.4, -Math.cos(a) * 0.5 * d * 2.4), tones[(v + k) % 4], { flat: true, gloss: 1, glow: 0.25 }), PART.fixed, v))
    }
  }
  return out
}

export function columnGeometry(kind: number): THREE.BufferGeometry {
  const soft = kind === METAL ? 0.06 : kind === ICE || kind === CORE ? 0.05 : 0.085
  return build([block(0.492, kind === METAL ? 0.07 : 0.11, soft), ...details(kind)])
}
