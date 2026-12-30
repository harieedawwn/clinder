// The ground as the player sees it: its own copy of the world, so blasts can break it cell by cell while the engine has
// already moved on. One instanced mesh per shape (a kind in one of its variants), holding only the cells on screen.
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import { FLOOR, LAYERS, type World } from '../../../core/dig/terrain'
import { rgb } from './geo'
import { GROUND, LOOKS } from './palette'
import { columnGeometries } from './terrainGeo'
import { FRAG, HEAD } from './terrainShader'
import { SIZE, type Shared } from './toon'

/** The part of the world on screen, in world units. */
export interface View { x0: number; x1: number; z0: number; z1: number }

interface Batch {
  mesh: THREE.Mesh
  geo: THREE.InstancedBufferGeometry
  cell: THREE.InstancedBufferAttribute
  state: THREE.InstancedBufferAttribute
  /** Every cell of this shape, on screen or not. */
  cells: number[]
}

interface Anim { i: number; from: number; t: number }

export class Terrain {
  readonly group = new THREE.Group()
  readonly kind = new Uint8Array(SIZE * SIZE)
  readonly hp = new Uint8Array(SIZE * SIZE)
  /** What is drawn now; 0 = pit floor. */
  readonly height = new Float32Array(SIZE * SIZE)
  readonly seeds = new Float32Array(SIZE * SIZE)
  private batches: Batch[] = []
  /** Per cell: its batch, and its place among the instances drawn now (−1 = off screen). */
  private home = new Uint8Array(SIZE * SIZE)
  private slot = new Int16Array(SIZE * SIZE)
  private flash = new Float32Array(SIZE * SIZE)
  private squash = new Float32Array(SIZE * SIZE)
  private view: View = { x0: -SIZE, x1: SIZE, z0: -SIZE, z1: SIZE }
  private anims: Anim[] = []
  private geos = new Map<string, THREE.BufferGeometry[]>()
  private stale = false
  private biome: BiomeId = 'doico'

  constructor(private shared: Shared) {
    for (let i = 0; i < this.seeds.length; i++) this.seeds[i] = ((Math.imul(i + 11, 2654435761) >>> 0) / 4294967296 + i * 0.137) % 1
  }

  static full(kind: number, hp: number): number {
    return kind === FLOOR ? 0 : GROUND[kind].h * (hp / LAYERS[kind])
  }

  /** Rebuild from the engine's world. */
  load(world: World, biome: BiomeId = this.biome): void {
    this.clear()
    this.biome = biome
    this.kind.set(world.kind)
    this.hp.set(world.hp)
    const lists = new Map<string, { kind: number; variant: number; cells: number[] }>()
    for (let i = 0; i < this.kind.length; i++) {
      const kind = this.kind[i]
      this.height[i] = Terrain.full(kind, this.hp[i])
      if (kind === FLOOR) continue
      const geos = this.shapes(kind)
      const v = Math.floor(((this.seeds[i] * 7.31) % 1) * 4)
      const variant = geos.indexOf(geos[v])
      const key = kind + '/' + variant
      const l = lists.get(key)
      if (l) l.cells.push(i)
      else lists.set(key, { kind, variant, cells: [i] })
    }
    for (const l of lists.values()) this.batches.push(this.batch(l.kind, l.variant, l.cells))
    this.stale = true
    this.sync()
  }

  private shapes(kind: number): THREE.BufferGeometry[] {
    const key = this.biome + kind
    let g = this.geos.get(key)
    if (!g) this.geos.set(key, (g = columnGeometries(kind, this.biome)))
    return g
  }

  private batch(kind: number, variant: number, cells: number[]): Batch {
    const src = this.shapes(kind)[variant]
    const geo = new THREE.InstancedBufferGeometry()
    for (const [name, attr] of Object.entries(src.attributes)) geo.setAttribute(name, attr)
    geo.setIndex(src.index)
    const cell = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 3), 3)
    const state = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 4), 4)
    for (const a of [cell, state]) a.setUsage(THREE.DynamicDrawUsage)
    for (const i of cells) this.home[i] = this.batches.length
    geo.setAttribute('iCell', cell)
    geo.setAttribute('iState', state)
    const g = { ...GROUND[kind], ...LOOKS[this.biome].ground[kind] }
    const strata = Array.from({ length: 8 }, (_, k) => new THREE.Vector3(...rgb(g.layers[Math.min(k, g.layers.length - 1)])))
    const uniforms = { ...this.shared, uCap: { value: new THREE.Vector3(...rgb(g.cap)) }, uStrata: { value: strata }, uLayers: { value: LAYERS[kind] }, uH: { value: g.h } }
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: HEAD, fragmentShader: FRAG }))
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    this.group.add(mesh)
    const batch = { mesh, geo, cell, state, cells }
    this.fill(batch)
    return batch
  }

  /** Keep only what the camera can see. The kept area is a little wider, so small moves change nothing. */
  reveal(v: View): void {
    const o = this.view
    const inside = v.x0 >= o.x0 && v.x1 <= o.x1 && v.z0 >= o.z0 && v.z1 <= o.z1
    if (inside && o.x1 - o.x0 + (o.z1 - o.z0) < v.x1 - v.x0 + (v.z1 - v.z0) + 14) return
    o.x0 = v.x0 - 2; o.x1 = v.x1 + 2; o.z0 = v.z0 - 2; o.z1 = v.z1 + 2
    for (const b of this.batches) this.fill(b)
  }

  private fill(b: Batch): void {
    const { x0, x1, z0, z1 } = this.view
    const cell = b.cell.array as Float32Array
    let n = 0
    for (const i of b.cells) {
      const x = (i % SIZE) + 0.5 - SIZE / 2
      const z = Math.floor(i / SIZE) + 0.5 - SIZE / 2
      this.slot[i] = -1
      if (this.height[i] <= 0 || x < x0 || x > x1 || z < z0 || z > z1) continue
      cell[n * 3] = x
      cell[n * 3 + 1] = z
      cell[n * 3 + 2] = this.seeds[i]
      b.state.setXYZW(n, this.height[i], this.hp[i], this.flash[i], this.squash[i])
      this.slot[i] = n++
    }
    b.geo.instanceCount = n
    b.mesh.visible = n > 0
    b.cell.needsUpdate = true
    b.state.needsUpdate = true
  }

  private write(i: number, flash: number, squash: number): void {
    this.flash[i] = flash
    this.squash[i] = squash
    const b = this.batches[this.home[i]]
    if (!b || this.slot[i] < 0) return
    b.state.setXYZW(this.slot[i], this.height[i], this.hp[i], flash, squash)
    b.state.needsUpdate = true
  }

  /** A blast reached this cell: `peeled` layers fly off; a broken cell opens the pit at once. */
  hit(i: number, peeled: number, broke: boolean): void {
    if (this.kind[i] === FLOOR) return
    const from = this.height[i]
    this.hp[i] = Math.max(0, this.hp[i] - peeled)
    if (broke) this.hp[i] = 0
    if (!this.hp[i]) {
      this.kind[i] = FLOOR
      this.height[i] = 0
      const k = this.anims.findIndex((a) => a.i === i)
      if (k >= 0) this.anims.splice(k, 1)
      this.write(i, 0, 0)
    } else {
      const a = this.anims.find((a) => a.i === i)
      if (a) Object.assign(a, { from, t: 0 })
      else this.anims.push({ i, from, t: 0 })
    }
    this.stale = true
  }

  /** The black hole tugs at a cell before it goes. */
  tug(i: number, amount: number): void {
    if (this.kind[i] !== FLOOR) this.write(i, amount * 0.25, -amount * 0.3)
  }

  step(dt: number): boolean {
    let n = 0
    for (const a of this.anims) {
      const i = a.i
      a.t += dt
      const k = Math.min(1, a.t / 0.32)
      const to = Terrain.full(this.kind[i], this.hp[i])
      // drops past its new height, then settles
      const e = 1 - Math.exp(-7 * k) * Math.cos(k * 9)
      this.height[i] = k === 1 ? to : Math.max(0.02, a.from + (to - a.from) * e)
      this.write(i, Math.max(0, 1 - a.t / 0.09), Math.sin(k * Math.PI) * 0.05)
      if (k < 1) this.anims[n++] = a
    }
    this.anims.length = n
    this.sync()
    return n > 0
  }

  private tileTop = new Uint8Array(SIZE * SIZE)

  /** After a reload: the tiles that still stand. */
  tiles(ink: ArrayLike<number>): void {
    for (let i = 0; i < this.tileTop.length; i++) this.tileTop[i] = ink[i] ? 1 : 0
    this.stale = true
  }

  /** Placed tiles throw shadows too. */
  setTile(i: number, on: boolean): void {
    this.tileTop[i] = on ? 1 : 0
    this.stale = true
  }

  /** The height map the shadows read: once a frame at most, however many cells changed. */
  private sync(): void {
    if (!this.stale) return
    this.stale = false
    const tex = this.shared.uHeights.value
    const d = tex.image.data as Uint8Array
    for (let i = 0; i < this.kind.length; i++) d[i * 4] = Math.round(Math.min(2, Math.max(Terrain.full(this.kind[i], this.hp[i]), this.tileTop[i] ? 0.4 : 0)) * 127.5)
    tex.needsUpdate = true
  }

  /** Ground height under a world point, for things that bounce. */
  groundAt(x: number, z: number): number {
    const cx = Math.floor(x + SIZE / 2)
    const cz = Math.floor(z + SIZE / 2)
    if (cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE) return -9
    return this.height[cz * SIZE + cx]
  }

  private clear(): void {
    for (const b of this.batches) {
      this.group.remove(b.mesh)
      ;(b.mesh.material as THREE.Material).dispose()
      b.geo.dispose()
    }
    this.batches = []
    this.anims = []
    this.flash.fill(0)
    this.squash.fill(0)
    this.tileTop.fill(0)
  }

  dispose(): void {
    this.clear()
    for (const list of this.geos.values()) for (const g of list) g.dispose()
  }
}
