// Glossy toy tiles: placed blocks, the pieces waiting in the tray and the one under the finger. Three instanced meshes
// share one geometry; tiles that are leaving (popped by a line) keep moving on their own while the cell is already free.
import * as THREE from 'three'
import { SIZE, type Shared } from './toon'
import { bottomless, box, build, part } from './geo'

const TILE_H = 0.4
const M = new THREE.Matrix4()
const Q = new THREE.Quaternion()
const E = new THREE.Euler()
const P = new THREE.Vector3()
const S = new THREE.Vector3()

export const cellX = (i: number) => (i % SIZE) + 0.5 - SIZE / 2
export const cellZ = (i: number) => Math.floor(i / SIZE) + 0.5 - SIZE / 2

/** Darker toward the foot, like coloured resin with light inside. */
function resin(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const y = g.attributes.position
  const c = g.attributes.color
  for (let i = 0; i < y.count; i++) {
    const k = Math.min(1, Math.max(0, y.getY(i) / TILE_H))
    c.setXYZ(i, 0.66 + 0.34 * k, 0.6 + 0.4 * k, 0.74 + 0.26 * k)
  }
  return g
}

/** A window of light lying on the cushion. */
const pane = (w: number, d: number, x: number, z: number) => part(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, TILE_H + 0.053, z), [1.9, 1.9, 1.9], { glow: 1 })

export function tileGeometry(): THREE.BufferGeometry {
  return build([
    resin(part(bottomless(box(0.96, TILE_H, 0.96, 0.15, 2).translate(0, TILE_H / 2, 0)), '#ffffff')),
    // a soft cushion on top, a little lighter
    part(bottomless(box(0.6, 0.1, 0.6, 0.048, 1).translate(0, TILE_H - 0.005, 0)), [1.1, 1.1, 1.1]),
    // the window it reflects, always in the same corner
    pane(0.2, 0.07, -0.13, -0.2),
    pane(0.07, 0.07, 0.04, -0.2),
  ])
}

/** A set of tile instances rewritten from a list. */
export class TileMesh {
  readonly group = new THREE.Group()
  private solid: THREE.InstancedMesh
  private n = 0

  constructor(geo: THREE.BufferGeometry, solid: THREE.Material, private cap: number) {
    this.solid = new THREE.InstancedMesh(geo, solid, cap)
    this.solid.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)
    this.solid.frustumCulled = false
    this.solid.matrixAutoUpdate = false
    this.solid.count = 0
    this.group.visible = false
    this.group.add(this.solid)
  }

  begin(): void {
    this.n = 0
  }

  add(x: number, y: number, z: number, s: number, color: readonly number[], sy = s, rx = 0, rz = 0): void {
    if (this.n >= this.cap) return
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, 0, rz)), S.set(s, sy, s))
    this.solid.setMatrixAt(this.n, M)
    const c = this.solid.instanceColor!.array
    c[this.n * 3] = color[0]
    c[this.n * 3 + 1] = color[1]
    c[this.n * 3 + 2] = color[2]
    this.n++
  }

  end(): void {
    this.solid.count = this.n
    this.group.visible = this.n > 0
    this.solid.instanceMatrix.needsUpdate = true
    this.solid.instanceColor!.needsUpdate = true
  }

  dispose(): void {
    this.solid.dispose()
  }
}

interface Leaving { i: number; ink: number; t: number; delay: number; to: 'sink' | 'pull'; x: number; z: number; popped?: boolean }

const HOT = [1.6, 1.6, 1.5]
const outBack = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2

export class Board {
  readonly mesh: TileMesh
  readonly ink = new Uint8Array(SIZE * SIZE)
  private landed = new Map<number, number>()
  private leaving: Leaving[] = []
  private dirty = true
  /** A cleared tile reached the floor (sound). */
  onpop: (k: number) => void = () => {}

  constructor(geo: THREE.BufferGeometry, solid: THREE.Material, private colors: () => [number, number, number][], private standing: (i: number, on: boolean) => void) {
    this.mesh = new TileMesh(geo, solid, SIZE * SIZE + 80)
  }

  load(ink: readonly number[]): void {
    this.leaving = []
    this.landed.clear()
    ink.forEach((v, i) => {
      this.ink[i] = v
      if (v) this.standing(i, true)
    })
    this.dirty = true
  }

  retheme(): void {
    this.dirty = true
  }

  place(cells: number[], ink: number): void {
    for (const i of cells) {
      this.ink[i] = ink
      this.landed.set(i, 0)
      this.standing(i, true)
    }
    this.dirty = true
  }

  /** Removes a tile now; returns its ink so the caller can throw debris. */
  take(i: number): number {
    const v = this.ink[i]
    this.ink[i] = 0
    this.landed.delete(i)
    if (v) this.standing(i, false)
    this.dirty = true
    return v
  }

  /** Line clear: an ink sweep runs along the tiles (white), then each one pops up and drops into the floor. */
  sweep(cells: { i: number; ink: number }[], order: (i: number) => number): void {
    for (const { i } of cells) {
      const ink = this.take(i)
      if (ink) this.leaving.push({ i, ink, t: 0, delay: order(i), to: 'sink', x: cellX(i), z: cellZ(i) })
    }
  }

  /** The black hole swallows a tile. */
  pull(i: number, x: number, z: number, delay: number): void {
    const ink = this.take(i)
    if (ink) this.leaving.push({ i, ink, t: 0, delay, to: 'pull', x, z })
  }

  step(dt: number): boolean {
    let moving = false
    for (const [i, t] of this.landed) {
      if (t + dt > 0.2) this.landed.delete(i)
      else this.landed.set(i, t + dt)
      moving = true
    }
    for (const l of this.leaving) l.t += dt
    const n = this.leaving.length
    if (n) this.leaving = this.leaving.filter((l) => l.t < l.delay + (l.to === 'sink' ? 0.42 : 0.6))
    if (!moving && !this.leaving.length && !n && !this.dirty) return false
    this.dirty = false
    this.write()
    return moving || n > 0
  }

  private write(): void {
    const c = this.colors()
    const m = this.mesh
    m.begin()
    for (let i = 0; i < this.ink.length; i++) {
      if (!this.ink[i]) continue
      const t = this.landed.get(i)
      if (t === undefined) m.add(cellX(i), 0, cellZ(i), 1, c[this.ink[i] - 1])
      else {
        // squash on contact, then back
        const k = t / 0.2
        const q = Math.sin(k * Math.PI) * 0.22 * (1 - k)
        m.add(cellX(i), 0, cellZ(i), 1 + q * 0.35, c[this.ink[i] - 1], 1 - q)
      }
    }
    let k = 0
    for (const l of this.leaving) {
      const base = c[l.ink - 1]
      const t = l.t - l.delay
      if (l.to === 'pull') {
        const e = Math.max(0, t / 0.6) ** 2.2
        const a = e * 5
        const dx = cellX(l.i) - l.x
        const dz = cellZ(l.i) - l.z
        const r = 1 - e
        m.add(l.x + (dx * Math.cos(a) - dz * Math.sin(a)) * r, Math.sin(Math.min(1, e * 1.6) * Math.PI * 0.6) * 0.9, l.z + (dx * Math.sin(a) + dz * Math.cos(a)) * r, Math.max(0.05, 1 - e), base, undefined, a, a * 0.7)
        continue
      }
      if (t < 0) {
        m.add(cellX(l.i), 0, cellZ(l.i), 1, base)
        continue
      }
      const hot = t < 0.09
      const up = Math.min(1, t / 0.12)
      const down = Math.max(0, (t - 0.12) / 0.3)
      if (down > 0.35 && !l.popped) {
        l.popped = true
        this.onpop(k)
      }
      k++
      const s = (1 + 0.12 * Math.sin(up * Math.PI)) * (1 - down ** 2.4)
      m.add(cellX(l.i), 0.24 * outBack(up) * (1 - down * down * 2.4), cellZ(l.i), Math.max(0.02, s), hot ? HOT : base)
    }
    m.end()
  }
}
