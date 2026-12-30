// Chunks of rock and tile, sparks, and coins. Simulated on the CPU, drawn as instanced meshes.
import * as THREE from 'three'
import { build, part, rock, tube } from '../gl/geo'
import { GOLD } from '../gl/palette'
import { hullMaterial, toonMaterial, type Shared } from '../gl/toon'

const M = new THREE.Matrix4()
const Q = new THREE.Quaternion()
const E = new THREE.Euler()
const P = new THREE.Vector3()
const S = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const G = 15
const young = (p: { t: number; life: number }) => p.t < p.life

interface Chunk { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; rz: number; sx: number; sz: number; s: number; t: number; life: number; c: readonly number[] }

/** Removes what is over, in place: no new array each frame. */
export function prune<T>(list: T[], alive: (x: T) => boolean): void {
  let n = 0
  for (const x of list) if (alive(x)) list[n++] = x
  list.length = n
}

const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, cap: number, color?: THREE.InstancedBufferAttribute) => {
  const m = new THREE.InstancedMesh(geo, mat, cap)
  m.instanceColor = color ?? new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)
  m.frustumCulled = false
  m.matrixAutoUpdate = false
  m.count = 0
  m.visible = false
  return m
}

export class Debris {
  readonly group = new THREE.Group()
  private list: Chunk[] = []
  private solid: THREE.InstancedMesh
  private hull: THREE.InstancedMesh
  /** Rises when a chunk is pulled toward this point (black hole). */
  well: { x: number; y: number; z: number; pull: number } | null = null

  outlines = true

  constructor(shared: Shared, private ground: (x: number, z: number) => number, private cap = 420) {
    const geo = build([part(rock(0.5, 21, 0, 0.3), '#ffffff', { flat: true })])
    this.solid = instanced(geo, toonMaterial(shared), cap)
    this.hull = instanced(geo, hullMaterial(shared), cap, this.solid.instanceColor!)
    this.hull.instanceMatrix = this.solid.instanceMatrix
    this.group.add(this.solid, this.hull)
  }

  /** Throws `n` chunks out of a cell, away from (ox, oz). */
  burst(x: number, y: number, z: number, n: number, color: readonly number[], power: number, ox: number, oz: number, size = 0.2): void {
    const dx = x - ox
    const dz = z - oz
    const len = Math.hypot(dx, dz) || 1
    for (let k = 0; k < n; k++) {
      if (this.list.length >= this.cap) this.list.shift()
      const a = Math.random() * Math.PI * 2
      const out = power * (0.35 + Math.random() * 0.9)
      this.list.push({
        x: x + (Math.random() - 0.5) * 0.7, y: y * Math.random() + 0.1, z: z + (Math.random() - 0.5) * 0.7,
        vx: (dx / len) * out + Math.cos(a) * 1.3, vy: 2.6 + power * (0.5 + Math.random() * 0.8), vz: (dz / len) * out + Math.sin(a) * 1.3,
        rx: Math.random() * 6, rz: Math.random() * 6, sx: (Math.random() - 0.5) * 18, sz: (Math.random() - 0.5) * 18,
        s: size * (0.5 + Math.random() ** 2 * 1.3), t: 0, life: 0.75 + Math.random() * 0.75, c: color,
      })
    }
  }

  step(dt: number): boolean {
    if (!this.list.length) {
      this.solid.visible = this.hull.visible = false
      return false
    }
    const w = this.well
    for (const p of this.list) {
      p.t += dt
      if (w) {
        const dx = w.x - p.x
        const dy = w.y - p.y
        const dz = w.z - p.z
        const d = Math.hypot(dx, dy, dz) + 0.2
        const f = (w.pull * dt) / d
        p.vx += (dx - dz * 0.7) * f
        p.vz += (dz + dx * 0.7) * f
        p.vy += dy * f
        if (d < 0.5) p.t = p.life
      } else p.vy -= G * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      p.rx += p.sx * dt
      p.rz += p.sz * dt
      const floor = this.ground(p.x, p.z) + p.s * 0.35
      if (p.y < floor && p.vy < 0) {
        // hit a wall it is far below: bounce back instead of climbing it
        if (floor - p.y > 0.3) { p.vx *= -0.4; p.vz *= -0.4; p.x += p.vx * dt * 2; p.z += p.vz * dt * 2 }
        else {
          p.y = floor
          p.vy = p.vy < -1.4 ? -p.vy * 0.38 : 0
          p.vx *= 0.62
          p.vz *= 0.62
          p.sx *= 0.5
          p.sz *= 0.5
        }
      }
    }
    prune(this.list, young)
    const col = this.solid.instanceColor!.array
    const n = this.list.length
    for (let k = 0; k < n; k++) {
      const p = this.list[k]
      const s = p.s * Math.min(1, (p.life - p.t) / 0.22)
      M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.rx, 0, p.rz)), S.set(s, s * 0.85, s))
      this.solid.setMatrixAt(k, M)
      col[k * 3] = p.c[0]
      col[k * 3 + 1] = p.c[1]
      col[k * 3 + 2] = p.c[2]
    }
    this.solid.count = this.hull.count = n
    this.solid.visible = n > 0
    this.hull.visible = n > 0 && this.outlines
    this.solid.instanceMatrix.needsUpdate = true
    this.solid.instanceColor!.needsUpdate = true
    return true
  }

  clear(): void {
    this.list = []
  }
}

interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; w: number }

const flying = (p: Spark) => p.t < p.life && p.y > -0.1

/** Bright slivers stretched along their flight. */
export class Sparks {
  readonly mesh: THREE.InstancedMesh
  private list: Spark[] = []

  constructor(private cap = 140) {
    const geo = new THREE.OctahedronGeometry(1, 0)
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vC; void main() { vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }',
    })
    this.mesh = instanced(geo, mat, cap)
  }

  burst(x: number, y: number, z: number, n: number, speed: number): void {
    for (let k = 0; k < n && this.list.length < this.cap; k++) {
      const a = Math.random() * Math.PI * 2
      const up = Math.random() * 0.9 + 0.12
      const v = speed * (0.5 + Math.random() * 0.8)
      const flat = Math.sqrt(Math.max(0, 1 - up * up * 0.8))
      this.list.push({ x, y, z, vx: Math.cos(a) * flat * v, vy: up * v, vz: Math.sin(a) * flat * v, t: 0, life: 0.22 + Math.random() * 0.3, w: 0.022 + Math.random() * 0.02 })
    }
  }

  step(dt: number): boolean {
    const had = this.list.length > 0
    for (const p of this.list) {
      p.t += dt
      p.vy -= 9 * dt
      const drag = Math.exp(-3.2 * dt)
      p.vx *= drag
      p.vy *= drag
      p.vz *= drag
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
    }
    if (!had) {
      this.mesh.visible = false
      return false
    }
    prune(this.list, flying)
    const col = this.mesh.instanceColor!.array
    for (let k = 0; k < this.list.length; k++) {
      const p = this.list[k]
      const f = 1 - p.t / p.life
      P.set(p.vx, p.vy, p.vz)
      const v = P.length()
      Q.setFromUnitVectors(UP, P.normalize())
      M.compose(S.set(p.x, p.y, p.z), Q, P.set(p.w * f, Math.min(0.42, 0.05 + v * 0.03) * (0.4 + f * 0.6), p.w * f))
      this.mesh.setMatrixAt(k, M)
      col[k * 3] = 1
      col[k * 3 + 1] = f > 0.6 ? 0.98 : f > 0.3 ? 0.8 : 0.5
      col[k * 3 + 2] = f > 0.6 ? 0.82 : f > 0.3 ? 0.3 : 0.2
    }
    this.mesh.count = this.list.length
    this.mesh.visible = this.list.length > 0
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
    return had
  }

  clear(): void {
    this.list = []
  }
}

interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; hold: number; spin: number; fx: number; fy: number; fz: number; value: number }

/** Coins hop out of the ground, hang for a beat, then fly to the counter. */
export class Coins {
  readonly mesh: THREE.InstancedMesh
  private list: Coin[] = []
  /** World point under the counter, refreshed every frame by the stage. */
  readonly target = new THREE.Vector3()
  onland: (value: number) => void = () => {}

  constructor(shared: Shared, private ground: (x: number, z: number) => number) {
    const geo = build([
      part(tube(0.17, 0.17, 0.055, 20), GOLD, { gloss: 1 }),
      part(tube(0.115, 0.115, 0.075, 18), '#ffdf80', { gloss: 1 }),
      part(new THREE.BoxGeometry(0.05, 0.09, 0.1), '#d9932b'),
    ])
    this.mesh = instanced(geo, toonMaterial(shared), 60)
  }

  pop(x: number, y: number, z: number, value: number, delay = 0): void {
    if (this.list.length >= 60) return this.onland(value)
    const a = Math.random() * Math.PI * 2
    const v = 0.7 + Math.random() * 1.3
    this.list.push({ x, y, z, vx: Math.cos(a) * v, vy: 4.4 + Math.random() * 1.4, vz: Math.sin(a) * v, t: -delay, hold: 0.55 + Math.random() * 0.16, spin: Math.random() * 6, fx: 0, fy: 0, fz: 0, value })
  }

  step(dt: number): boolean {
    const had = this.list.length > 0
    if (!had) {
      this.mesh.visible = false
      return false
    }
    const T = this.target
    const FLY = 0.42
    prune(this.list, (c) => {
      const before = c.t
      c.t += dt
      if (c.t < 0) return true
      c.spin += dt * 9
      if (c.t < c.hold) {
        c.vy -= G * dt
        c.x += c.vx * dt
        c.y += c.vy * dt
        c.z += c.vz * dt
        const f = Math.max(0, this.ground(c.x, c.z)) + 0.16
        if (c.y < f) { c.y = f; c.vy = Math.abs(c.vy) * 0.4; c.vx *= 0.5; c.vz *= 0.5 }
        return true
      }
      if (before < c.hold) { c.fx = c.x; c.fy = c.y; c.fz = c.z }
      const k = Math.min(1, (c.t - c.hold) / FLY)
      const e = k * k * (3 - 2 * k) * k
      c.x = c.fx + (T.x - c.fx) * e
      c.y = c.fy + (T.y - c.fy) * e + Math.sin(k * Math.PI) * 0.5
      c.z = c.fz + (T.z - c.fz) * e
      if (k < 1) return true
      this.onland(c.value)
      return false
    })
    let n = 0
    for (const c of this.list) {
      if (c.t < 0) continue
      const k = Math.max(0, (c.t - c.hold) / FLY)
      const s = Math.min(1, c.t / 0.08) * (1.25 - k * 0.8)
      M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(Math.PI / 2 - 0.3, 0, c.spin)), S.setScalar(s))
      this.mesh.setMatrixAt(n++, M)
    }
    this.mesh.count = n
    this.mesh.visible = n > 0
    this.mesh.instanceMatrix.needsUpdate = true
    return had
  }

  clear(): void {
    this.list = []
  }
}
