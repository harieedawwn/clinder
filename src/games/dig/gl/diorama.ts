// A mine in miniature, for the start screen and Sổ mỏ: a slab of its bedrock, a few blocks of its ground around a
// pit, and its props.
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import { DIRT, GRAVEL, HOT, ICE, MUSH, ORE, SAND, STONE, WALL } from '../../../core/dig/terrain'
import { chestParts } from './finds'
import { ball, box, build, part, tube } from './geo'
import { GROUND, LOOKS } from './palette'
import { props, type Variant } from './props'

/** [kind, prop variant or 0] row by row; null = the pit. */
type Cell = [number, number] | null
const PLANS: Record<BiomeId, Cell[]> = {
  doico: [[STONE, 0], [DIRT, 2], [DIRT, 3], [DIRT, 1], null, [ORE, 0], [GRAVEL, 0], null, [DIRT, 2]],
  samac: [[STONE, 0], [SAND, 2], [SAND, 3], [SAND, 1], null, [SAND, 2], [GRAVEL, 0], null, [SAND, 0]],
  bang: [[STONE, 0], [DIRT, 2], [ICE, 0], [ICE, 0], null, [DIRT, 2], [DIRT, 3], null, [DIRT, 1]],
  lua: [[HOT, 0], [DIRT, 3], [HOT, 0], [DIRT, 2], null, [HOT, 0], [DIRT, 1], null, [STONE, 0]],
  co: [[WALL, 0], [WALL, 0], [DIRT, 2], [WALL, 0], null, [DIRT, 3], [STONE, 0], null, [DIRT, 2]],
  nam: [[STONE, 0], [MUSH, 0], [DIRT, 2], [DIRT, 1], null, [DIRT, 3], [GRAVEL, 0], null, [MUSH, 0]],
}

export function diorama(biome: BiomeId): THREE.BufferGeometry {
  const look = LOOKS[biome]
  const out: THREE.BufferGeometry[] = [part(box(3.1, 0.5, 3.1, 0.14, 2).translate(0, -0.25, 0), look.bedrock[2])]
  PLANS[biome].forEach((cell, k) => {
    const x = (k % 3) - 1
    const z = Math.floor(k / 3) - 1
    if (!cell) return void out.push(part(box(0.9, 0.06, 0.9, 0.02, 1).translate(x, 0.02, z), look.floor.slot))
    const [kind, variant] = cell
    const g = { ...GROUND[kind], ...look.ground[kind] }
    const h = GROUND[kind].h * 1.1
    out.push(part(box(0.96, h, 0.96, 0.13, 3).translate(x, h / 2, z), g.layers[g.layers.length > 1 ? 1 : 0]))
    out.push(part(box(0.98, 0.13, 0.98, 0.062, 3).translate(x, h - 0.03, z), g.cap, { gloss: kind === ICE ? 0.8 : 0 }))
    if (kind === MUSH) out.push(part(tube(0.13, 0.17, 0.2, 12).translate(x, h + 0.1, z), '#ffeed8'), part(ball(0.4, 2).scale(1, 0.6, 1).translate(x, h + 0.3, z), '#3fe0d0', { gloss: 0.8, glow: 0.45 }))
    else if (kind === HOT) out.push(...[[-0.15, -0.1, 0.5], [0.14, 0.12, -0.5]].map(([dx, dz, a]) => part(box(0.34, 0.03, 0.06, 0.012, 1).rotateY(a).translate(x + dx, h + 0.04, z + dz), '#ff7a22', { glow: 1 })))
    else if (kind === ORE) out.push(part(new THREE.OctahedronGeometry(0.2, 0).translate(x - 0.06, h + 0.1, z + 0.08), '#ffbe35', { flat: true, gloss: 1 }), part(new THREE.OctahedronGeometry(0.12, 0).translate(x + 0.18, h + 0.07, z - 0.14), '#ffd566', { flat: true, gloss: 1 }))
    else if (kind === WALL) out.push(part(box(0.84, 0.16, 0.42, 0.05, 1).translate(x, h + 0.08, z - 0.2), '#d8ba86'), part(box(0.4, 0.14, 0.36, 0.05, 1).translate(x + 0.2, h + 0.07, z + 0.22), '#b9955f'))
    if (variant) for (const p of props(biome, variant as Variant)) out.push(p.scale(1.15, 1.15, 1.15).translate(x, h + 0.035, z))
  })
  if (biome === 'samac' || biome === 'co') for (const p of chestParts('#9a5434', '#c0713a')) out.push(p.scale(0.8, 0.8, 0.8).translate(0, 0.05, 0.02))
  return build(out)
}
