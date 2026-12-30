// What shows of the buried things: a chest poking out of the rock, a spring, a fossil, the flag of a việc phụ, lava
// left on the floor. Buried things show near the pit (everywhere with Bản đồ cũ).
import * as THREE from 'three'
import { CHEST, FLOOR, FOSSIL, HOLLOW, SPRING, VAULT, VEIN, type World } from '../../../core/dig/terrain'
import { ball, box, build, crystal, part, ring, tube } from './geo'
import { GOLD } from './palette'
import type { Terrain } from './terrain'
import { cellX, cellZ } from './tiles'
import { SIZE } from './toon'

const shiny = { gloss: 1 }

export function chestParts(body: string, lid: string): THREE.BufferGeometry[] {
  const out = [part(box(0.56, 0.24, 0.4, 0.05, 2).translate(0, 0.12, 0), body)]
  out.push(part(tube(0.2, 0.2, 0.56, 14).rotateZ(Math.PI / 2).scale(1, 0.75, 1).translate(0, 0.24, 0), lid, { gloss: 0.4 }))
  for (const x of [-0.18, 0.18]) out.push(part(box(0.065, 0.27, 0.43, 0.02, 1).translate(x, 0.135, 0), GOLD, shiny), part(tube(0.212, 0.212, 0.065, 14).rotateZ(Math.PI / 2).scale(1, 0.75, 1).translate(x, 0.24, 0), GOLD, shiny))
  out.push(part(box(0.11, 0.11, 0.05, 0.02, 1).translate(0, 0.22, 0.22), '#fff0b0', { gloss: 1, glow: 0.35 }))
  return out
}

export function ammonite(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [part(tube(0.3, 0.32, 0.04, 20).translate(0, 0.02, 0), '#8a6a54')]
  for (let k = 0; k < 16; k++) {
    const a = k * 0.55
    const r = 0.03 + k * 0.012
    out.push(part(ball(0.03 + k * 0.0042, 1).translate(Math.cos(a) * r, 0.07, Math.sin(a) * r), k % 2 ? '#fff0d2' : '#e8c99a'))
  }
  return out
}

const SHAPES: Record<string, () => THREE.BufferGeometry[]> = {
  chest: () => chestParts('#9a5434', '#c0713a'),
  vault: () => chestParts('#3f3a7a', '#5a55a8'),
  hollow: () => [
    part(ring(0.2, 0.05, 20).rotateX(Math.PI / 2).translate(0, 0.03, 0), '#c9b6d8'),
    part(tube(0.19, 0.19, 0.02, 20).translate(0, 0.012, 0), '#130c20'),
    part(ball(0.12, 2).translate(0, 0.06, 0), '#39405a', shiny),
    part(tube(0.014, 0.014, 0.16, 6).rotateZ(-0.6).translate(0.09, 0.19, 0), '#fff0d2'),
    part(ball(0.04, 1).translate(0.14, 0.26, 0), '#ffd35a', { glow: 1 }),
  ],
  spring: () => [
    part(ring(0.26, 0.045, 24).rotateX(Math.PI / 2).translate(0, 0.035, 0), '#bfeaff', shiny),
    part(tube(0.25, 0.25, 0.04, 24).translate(0, 0.02, 0), '#2f9ae0', { gloss: 1, glow: 0.3 }),
    part(ring(0.13, 0.016, 20).rotateX(Math.PI / 2).translate(0, 0.045, 0), '#dff8ff', { glow: 0.8 }),
    ...[[0, 0.2, 0], [0.09, 0.14, 0.05], [-0.07, 0.11, -0.04]].map(([x, y, z]) => part(ball(0.035, 1).scale(1, 1.3, 1).translate(x, y, z), '#8fdcff', { gloss: 1, glow: 0.3 })),
  ],
  fossil: ammonite,
  vein: () => [0, 1, 2, 3, 4].map((k) => {
    const a = k * 1.256
    const tall = k ? 0.26 + (k % 2) * 0.08 : 0.46
    return part(crystal(k ? 0.075 : 0.11, tall).rotateZ(k ? 0.45 : 0).rotateY(-a).translate(k ? Math.cos(a) * 0.17 : 0, 0, k ? Math.sin(a) * 0.17 : 0), k % 2 ? '#fff0a0' : GOLD, { flat: true, gloss: 1, glow: 0.3 })
  }),
  flag: () => [
    part(tube(0.26, 0.3, 0.07, 18).translate(0, 0.035, 0), '#59658a', shiny),
    part(tube(0.028, 0.028, 1.1, 8).translate(0, 0.6, 0), '#fff0d2'),
    part(new THREE.ConeGeometry(0.19, 0.5, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.25).translate(0.25, 0.96, 0), '#ff5a5a', { glow: 0.25 }),
    part(ball(0.055, 1).translate(0, 1.18, 0), GOLD, shiny),
  ],
  lava: () => [
    part(box(0.88, 0.05, 0.88, 0.02, 1).translate(0, 0.02, 0), '#ff6a1a', { glow: 0.95 }),
    ...[[-0.2, -0.14, 0.13], [0.18, 0.1, 0.16], [0.02, -0.26, 0.08], [-0.12, 0.2, 0.09]].map(([x, z, r]) => part(ball(r, 1).scale(1, 0.4, 1).translate(x, 0.045, z), '#ffd35a', { glow: 1 })),
    ...[[0.24, -0.2], [-0.27, 0.06]].map(([x, z]) => part(box(0.2, 0.04, 0.16, 0.018, 1).rotateY(x * 3).translate(x, 0.05, z), '#3a1420')),
  ],
}

const NAME: Partial<Record<number, string>> = { [CHEST]: 'chest', [VAULT]: 'vault', [HOLLOW]: 'hollow', [SPRING]: 'spring', [FOSSIL]: 'fossil', [VEIN]: 'vein' }
const CAP = 80
const M = new THREE.Matrix4()

export class Finds {
  readonly group = new THREE.Group()
  /** The picture's own copy: a find leaves when the show reaches it. */
  private find = new Uint8Array(SIZE * SIZE)
  private lava: number[] = []
  private flag = -1
  private meshes = new Map<string, THREE.InstancedMesh[]>()
  reveal = false

  constructor(private solid: THREE.Material, private hull: THREE.Material, private terrain: Terrain) {}

  load(world: World, flag = -1): void {
    this.find.set(world.find)
    this.lava = [...world.lava]
    this.flag = flag
    this.draw()
  }

  /** Build every shape now, so a chest coming into view never holds up a blast. */
  warm(): void {
    for (const name of Object.keys(SHAPES)) if (!this.meshes.has(name)) this.make(name)
    this.draw()
  }

  take(i: number): void {
    this.find[i] = 0
    this.draw()
  }

  cool(): void {
    this.lava = []
    this.draw()
  }

  private near(i: number): boolean {
    const x = i % SIZE
    const y = Math.floor(i / SIZE)
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < SIZE && y + dy < SIZE && this.terrain.kind[(y + dy) * SIZE + x + dx] === FLOOR) return true
    return false
  }

  /** Rebuild the instances: call whenever the ground changed. */
  draw(): void {
    const at = new Map<string, number[]>()
    const add = (name: string, i: number) => (at.get(name) ?? at.set(name, []).get(name)!).push(i)
    for (let i = 0; i < this.find.length; i++) {
      const name = NAME[this.find[i]]
      if (name && this.terrain.kind[i] !== FLOOR && (this.reveal || this.near(i))) add(name, i)
    }
    if (this.flag >= 0) add('flag', this.flag)
    for (const i of this.lava) add('lava', i)
    for (const name of at.keys()) if (!this.meshes.has(name)) this.make(name)
    for (const [name, pair] of this.meshes) {
      const cells = (at.get(name) ?? []).slice(0, CAP)
      cells.forEach((i, k) => pair[0].setMatrixAt(k, M.makeTranslation(cellX(i), this.terrain.height[i], cellZ(i))))
      for (const m of pair) {
        m.count = cells.length
        m.visible = cells.length > 0
      }
      pair[0].instanceMatrix.needsUpdate = true
    }
  }

  private make(name: string): void {
    const geo = build(SHAPES[name]())
    const solid = new THREE.InstancedMesh(geo, this.solid, CAP)
    const hull = new THREE.InstancedMesh(geo, this.hull, CAP)
    hull.instanceMatrix = solid.instanceMatrix
    for (const m of [solid, hull]) {
      m.frustumCulled = false
      m.matrixAutoUpdate = false
      this.group.add(m)
    }
    this.meshes.set(name, [solid, hull])
  }

  dispose(): void {
    for (const [solid] of this.meshes.values()) solid.geometry.dispose()
    this.meshes.clear()
    this.group.clear()
  }
}
