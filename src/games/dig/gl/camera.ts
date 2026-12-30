// A long-lens camera over the pit. It frames what matters (pit + a margin), leans a little when the player drags the
// world, springs back, shakes on impact, and circles the finished crater.
import * as THREE from 'three'
import { FLOOR } from '../../../core/dig/terrain'
import type { View } from './terrain'
import { SIZE } from './toon'

const FOV = 24
const wobble = (t: number, a: number, b: number) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.3) * 0.4
const TAN = Math.tan((FOV * Math.PI) / 360)
const PITCH = 1.02
const ORBIT_PITCH = 0.72

/** Free part of the canvas in CSS px, between the HUD and the tray. */
export interface Frame { w: number; h: number; top: number; bottom: number; left: number; right: number }

export class Rig {
  readonly cam = new THREE.PerspectiveCamera(FOV, 1, 4, 260)
  /** Centre and half size of the pit, for the stage light. */
  readonly pit = { x: 0, z: 0, hx: 1, hz: 1 }
  /** World units per CSS px at the target. */
  upp = 0.02
  orbiting = false
  reduced = false
  private frame: Frame = { w: 1, h: 1, top: 0, bottom: 0, left: 0, right: 0 }
  private goal = { x: 0, z: 0, d: 30 }
  private now = { x: 0, z: 0, d: 30, yaw: 0, pitch: PITCH, zoom: 1, kick: 0 }
  private look = { yaw: 0, pitch: 0, zoom: 1, held: false }
  private spin = 0
  private probe = new THREE.Vector3()
  private way = new THREE.Vector3()
  private trauma = 0
  private shakeT = 0
  private box = { x0: -1, x1: 1, z0: -1, z1: 1 }
  private snap = true
  private scene: { pitch: number; zoom: number } | null = null

  resize(frame: Frame): void {
    this.frame = frame
    this.cam.aspect = frame.w / Math.max(1, frame.h)
    this.aim()
    this.snap = true
  }

  /** Follow the pit as it grows. */
  fit(kind: Uint8Array, instant = false): void {
    let x0 = SIZE, x1 = 0, z0 = SIZE, z1 = 0
    for (let i = 0; i < kind.length; i++) {
      if (kind[i] !== FLOOR) continue
      const x = i % SIZE
      const z = Math.floor(i / SIZE)
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); z0 = Math.min(z0, z); z1 = Math.max(z1, z + 1)
    }
    if (x1 <= x0) return
    this.box = { x0: x0 - SIZE / 2, x1: x1 - SIZE / 2, z0: z0 - SIZE / 2, z1: z1 - SIZE / 2 }
    Object.assign(this.pit, { x: (this.box.x0 + this.box.x1) / 2, z: (this.box.z0 + this.box.z1) / 2, hx: (this.box.x1 - this.box.x0) / 2, hz: (this.box.z1 - this.box.z0) / 2 })
    this.aim()
    if (instant) this.snap = true
  }

  private aim(): void {
    const f = this.frame
    const rw = Math.max(80, f.w - f.left - f.right)
    const rh = Math.max(80, f.h - f.top - f.bottom)
    const b = this.box
    if (this.orbiting) {
      // the whole crater with a generous border
      const r = Math.min(SIZE, Math.max(20, Math.max(b.x1 - b.x0, b.z1 - b.z0) + 10)) * 1.4
      this.goal = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, d: (Math.max(r / rw, (r * 0.7) / rh) * f.h) / (2 * TAN) }
      return
    }
    // never closer than 7 cells across; the margin shows where the next blast can go
    const w = Math.max(7, b.x1 - b.x0 + 4.4)
    const h = Math.max(6, b.z1 - b.z0 + 4)
    const upp = Math.max(w / rw, (h * Math.sin(PITCH) + 0.6) / rh)
    this.goal = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, d: (upp * f.h) / (2 * TAN) }
  }

  orbit(on: boolean): void {
    this.orbiting = on
    this.spin = 0
    this.aim()
  }

  /** Drag on empty ground: a peek, not a camera mode. */
  lean(dx: number, dy: number): void {
    const l = this.look
    l.held = true
    l.yaw = Math.max(-0.5, Math.min(0.5, l.yaw - dx * 0.004))
    l.pitch = Math.max(-0.34, Math.min(0.3, l.pitch + dy * 0.0032))
  }

  pinch(ratio: number): void {
    this.look.held = true
    this.look.zoom = Math.max(0.55, Math.min(1.9, this.look.zoom * ratio))
  }

  release(): void {
    this.look = { yaw: 0, pitch: 0, zoom: 1, held: false }
  }

  /** A set angle for a big moment; null hands the camera back. */
  cinema(pitch: number | null, zoom = 1): void {
    this.scene = pitch === null || this.reduced ? null : { pitch, zoom }
  }

  hit(trauma: number, kick: number): void {
    if (this.reduced) return
    this.trauma = Math.min(1, Math.max(this.trauma, trauma) + trauma * 0.15)
    this.now.kick += kick
  }

  step(dt: number): boolean {
    const n = this.now
    const g = this.goal
    const l = this.look
    if (this.orbiting && !this.reduced) this.spin += dt * 0.16
    const yaw = l.yaw + this.spin
    const pitch = (this.orbiting ? ORBIT_PITCH : (this.scene?.pitch ?? PITCH)) + l.pitch
    const zoom = l.zoom * (this.scene?.zoom ?? 1)
    const k = this.snap ? 1 : 1 - Math.exp(-dt * (l.held ? 16 : this.orbiting || this.scene ? 2.4 : 5))
    this.snap = false
    n.x += (g.x - n.x) * k
    n.z += (g.z - n.z) * k
    n.d += (g.d - n.d) * k
    n.yaw += (yaw - n.yaw) * k
    n.pitch += (pitch - n.pitch) * k
    n.zoom += (zoom - n.zoom) * k
    n.kick *= Math.exp(-dt * 4.5)
    this.trauma = Math.max(0, this.trauma - dt * 1.5)
    this.shakeT += dt
    this.apply()
    return (
      this.orbiting || this.trauma > 0 || n.kick > 0.0005 || l.held ||
      Math.abs(g.d - n.d) > 0.01 || Math.abs(g.x - n.x) + Math.abs(g.z - n.z) > 0.004 ||
      Math.abs(yaw - n.yaw) + Math.abs(pitch - n.pitch) + Math.abs(zoom - n.zoom) > 0.0008
    )
  }

  private apply(): void {
    const n = this.now
    const f = this.frame
    const d = (n.d / n.zoom) * (1 + n.kick)
    const c = this.cam
    const flat = Math.cos(n.pitch) * d
    c.position.set(n.x + Math.sin(n.yaw) * flat, Math.sin(n.pitch) * d, n.z + Math.cos(n.yaw) * flat)
    c.up.set(0, 1, 0)
    c.lookAt(n.x, 0, n.z)
    const s = this.trauma ** 2
    const t = this.shakeT
    if (s > 0) {
      c.rotateZ(wobble(t, 61, 97) * s * 0.02)
      c.translateX(wobble(t, 73, 113) * s * d * 0.011)
      c.translateY(wobble(t, 83, 127) * s * d * 0.011)
    }
    c.near = Math.max(2, d - 45)
    c.far = d + 60
    // centre the target in the free area instead of the canvas
    c.setViewOffset(f.w, f.h, -(f.left - f.right) / 2, -(f.top - f.bottom) / 2, f.w, f.h)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.upp = (2 * d * TAN) / f.h
  }

  /** Where the ray through a canvas point meets the plane y = `y`. */
  ground(px: number, py: number, y = 0, out = new THREE.Vector3()): THREE.Vector3 {
    const f = this.frame
    out.set((px / f.w) * 2 - 1, 1 - (py / f.h) * 2, 0.5).unproject(this.cam)
    const o = this.cam.position
    const dir = this.way.copy(out).sub(o)
    const t = (y - o.y) / Math.min(-1e-4, dir.y)
    return out.copy(dir).multiplyScalar(t).add(o)
  }

  /** A point just in front of the lens under a canvas position (coins fly there). */
  lens(px: number, py: number, out: THREE.Vector3): THREE.Vector3 {
    const f = this.frame
    out.set((px / f.w) * 2 - 1, 1 - (py / f.h) * 2, 0).unproject(this.cam)
    return out.sub(this.cam.position).multiplyScalar(1.6).add(this.cam.position)
  }

  screen(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.cam)
    return { x: (v.x * 0.5 + 0.5) * this.frame.w, y: (0.5 - v.y * 0.5) * this.frame.h }
  }

  /** The ground on screen, with room for what stands just outside and leans in. */
  see(out: View): View {
    const f = this.frame
    out.x0 = out.z0 = Infinity
    out.x1 = out.z1 = -Infinity
    for (let k = 0; k < 4; k++) {
      const p = this.ground(k & 1 ? f.w : 0, k & 2 ? f.h : 0, 0, this.probe)
      out.x0 = Math.min(out.x0, p.x); out.x1 = Math.max(out.x1, p.x)
      out.z0 = Math.min(out.z0, p.z); out.z1 = Math.max(out.z1, p.z)
    }
    const m = 0.5 + 2 / Math.tan(Math.max(0.3, this.now.pitch))
    out.x0 -= m; out.x1 += m; out.z0 -= m; out.z1 += m
    return out
  }

  get pitch(): number {
    return PITCH
  }
}
