// One column shape per terrain kind: a rounded block plus the small things that lie on it. Heights are relative to the
// column's top, which the vertex shader places, so peeling a layer never distorts the bevels.
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import { CORE, DIRT, GRAVEL, HOT, ICE, METAL, MUSH, ORE, SAND, STONE, WALL } from '../../../core/dig/terrain'
import { ball, bottomless, box, build, crystal, part, rand, rock, tube } from './geo'
import { GOLD } from './palette'
import { props, type Variant } from './props'

/** Which vertices show: the block itself, things that go with the first layer, things that stay to the end. */
export const PART = { block: 0, loose: 1, fixed: 2 } as const

/** aTag = (part, variant 0 = always / 1–3 = only in that variant's shape, 1 when the vertex hangs from the top). */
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
  const rows: [number, number, number, number][] = [[0, 0, 0, 0], [0, -bevel, 0, 1], [bevel * 0.293, -bevel * 0.293, Math.PI / 4, 1], [bevel, 0, Math.PI / 2, 1]]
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

function details(kind: number, biome: BiomeId): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = []
  const rnd = rand(kind * 977 + 5)
  const spot = (r: number): [number, number] => [(rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r]
  // the soft ground wears the mine's own props
  if (kind === DIRT || kind === SAND) {
    for (let v = 1; v <= 3; v++) for (const g of props(biome, v as Variant)) out.push(tag(g, PART.loose, v))
  } else if (kind === HOT) {
    for (const [x, z, a] of [[-0.14, -0.1, 0.5], [0.12, 0.02, -0.5], [-0.02, 0.2, 1.1]]) out.push(tag(part(box(0.3, 0.03, 0.045, 0.012, 1).rotateY(a).translate(x, 0.008, z), '#ff7a22', { glow: 1 }), PART.loose))
    for (let v = 1; v <= 2; v++) out.push(tag(part(rock(0.12, v * 11, 0, 0.3).scale(1, 0.7, 1).translate(v === 1 ? 0.14 : -0.16, 0.05, -0.12), '#2c1a2a', { flat: true }), PART.loose, v))
    out.push(tag(part(ball(0.06, 1).translate(0.18, 0.02, 0.16), '#ffd35a', { glow: 1 }), PART.loose, 3))
  } else if (kind === WALL) {
    // two courses of dressed stone
    for (const [x, z, w, c] of [[-0.21, -0.2, 0.4, '#d0b07c'], [0.22, -0.2, 0.4, '#b9955f'], [-0.3, 0.2, 0.22, '#c2a06c'], [0.11, 0.2, 0.6, '#d8ba86']] as const)
      out.push(tag(part(box(w, 0.1, 0.36, 0.035, 1).translate(x, 0.02, z), c), PART.loose))
    out.push(tag(part(ball(0.07, 1).scale(1.4, 0.5, 1).translate(-0.2, 0.08, 0.1), '#6e9c48'), PART.loose, 2))
  } else if (kind === MUSH) {
    // the mushroom is the cell: it stays until the ground goes
    out.push(tag(part(tube(0.13, 0.17, 0.22, 14).translate(0, 0.1, 0), '#ffeed8'), PART.fixed))
    out.push(tag(part(ball(0.4, 2).scale(1, 0.6, 1).translate(0, 0.3, 0), '#3fe0d0', { gloss: 0.8, glow: 0.45 }), PART.fixed))
    out.push(tag(part(tube(0.34, 0.3, 0.05, 20).translate(0, 0.21, 0), '#d8fff6', { glow: 0.8 }), PART.fixed))
    for (const [x, z, r] of [[-0.18, -0.12, 0.07], [0.19, -0.02, 0.055], [-0.02, 0.2, 0.06], [0.08, -0.22, 0.04]]) out.push(tag(part(ball(r, 1).scale(1, 0.5, 1).translate(x, 0.3 + Math.sqrt(Math.max(0, 0.16 - x * x - z * z)) * 0.6, z), '#ffffff', { glow: 1 }), PART.fixed))
  } else if (kind === GRAVEL) {
    // a few smooth river stones, not a scatter of crumbs
    const tones = ['#d29a78', '#7a5a74', '#c4866a']
    for (let v = 0; v <= 3; v++) for (let k = 0; k < (v ? 2 : 1); k++) {
      const a = v * 1.7 + k * 2.9 + 0.4
      const d = v ? 0.24 : 0.05
      const r = v ? 0.1 + rnd() * 0.04 : 0.17
      out.push(tag(part(ball(r, 1).scale(1.2, 0.62, 0.95).rotateY(a).translate(Math.cos(a) * d, r * 0.18, Math.sin(a) * d), tones[(v + k) % 3], { gloss: 0.35 }), PART.loose, v))
    }
  } else if (kind === STONE) {
    // one cut slab, sometimes with a chip beside it
    out.push(tag(part(box(0.56, 0.1, 0.56, 0.045, 1).translate(0, 0.01, 0), '#8093c4'), PART.loose))
    for (let v = 1; v <= 2; v++) out.push(tag(part(rock(0.13, v * 7, 0, 0.16).scale(1.1, 0.75, 1).translate(v === 1 ? 0.12 : -0.14, 0.08, 0.1), '#9aabd6', { flat: true }), PART.loose, v))
  } else if (kind === ORE) {
    for (let k = 0; k < 3; k++) {
      const r = [0.2, 0.13, 0.1][k]
      out.push(tag(part(new THREE.OctahedronGeometry(r, 0).scale(1, 0.95, 1).rotateY(k * 0.9 + 0.3).rotateX(0.25).translate([-0.08, 0.2, 0.12][k], 0.05, [-0.06, 0.12, -0.22][k]), ['#ffbe35', '#ffd566', '#ff9f2e'][k], { flat: true, gloss: 1, glow: 0.12 }), PART.fixed))
    }
    for (let q = 0; q < 4; q++) for (let k = 0; k < 2; k++) out.push(tag(part(new THREE.OctahedronGeometry(k ? 0.07 : 0.1, 0).translate(k ? 0.2 : -0.14, k ? -0.18 : -0.24, 0.46).rotateY((q * Math.PI) / 2), k ? '#ffd566' : GOLD, { flat: true, gloss: 1 }), PART.fixed))
  } else if (kind === ICE) {
    // light caught inside: two slanted bars; a shard cluster on some
    for (const [x, w] of [[-0.12, 0.09], [0.03, 0.04]]) out.push(tag(part(box(w, 0.02, 0.5, 0.009, 1).rotateY(-0.6).translate(x, 0.004, 0), '#c5f3fa', { glow: 0.6 }), PART.loose))
    for (let k = 0; k < 3; k++) out.push(tag(part(put(crystal(0.1 - k * 0.02, 0.34 - k * 0.08), 0.12 - k * 0.13, -0.02, 0.12 + (k % 2) * 0.1, k, 0.15 * k, 0.28 - k * 0.3), ['#a6ecf7', '#e6fcff', '#7fdcf0'][k], { flat: true, gloss: 1 }), PART.loose, 2))
  } else if (kind === METAL) {
    out.push(tag(part(box(0.62, 0.11, 0.62, 0.05, 1), '#6075b0', { gloss: 0.7 }), PART.loose))
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(tag(part(ball(0.05, 1).scale(1, 0.7, 1).translate(x * 0.21, 0.06, z * 0.21), '#e9b06a', { gloss: 1 }), PART.loose))
    out.push(tag(part(tube(0.12, 0.12, 0.06, 6).translate(0, 0.07, 0), '#d6824a', { gloss: 0.6 }), PART.loose, 2))
  } else if (kind === CORE) {
    const tones = ['#ff8fd8', '#6ff0f2', '#b78bff', '#ff8fd8']
    for (let v = 0; v <= 3; v++) for (let k = 0; k < (v ? 1 : 2); k++) {
      const a = v * 1.6 + k * 2.6
      const tall = v ? 0.3 + rnd() * 0.08 : 0.46 - k * 0.18
      const d = v ? 0.25 : k * 0.17
      out.push(tag(part(put(crystal(0.085 + tall * 0.13, tall), Math.cos(a) * d, -0.03, Math.sin(a) * d, a, Math.sin(a) * d * 1.2, -Math.cos(a) * d * 1.2), tones[(v + k) % 4], { flat: true, gloss: 1, glow: 0.35 }), PART.fixed, v))
    }
  }
  return out
}

/** The shapes of a kind by variant (0–3), each holding only what its cells show; equal ones are the same object. */
export function columnGeometries(kind: number, biome: BiomeId): THREE.BufferGeometry[] {
  const soft = kind === METAL || kind === WALL ? 0.085 : kind === ICE || kind === CORE ? 0.1 : 0.13
  // half a cell wide: neighbours meet, and the line between them is drawn by the shader
  const all = [block(0.5, soft + 0.05, soft), ...details(kind, biome).map(bottomless)]
  const own = (v: number) => all.filter((g) => g.attributes.aTag.getY(0) === v)
  const base = own(0)
  const plain = build(base)
  return [0, 1, 2, 3].map((v) => (v && own(v).length ? build([...base, ...own(v)]) : plain))
}
