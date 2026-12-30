// Bombs in the world: one under the finger, the armed ones, and the one going off (which the motions move by hand).
import * as THREE from 'three'
import type { BombId, Dir, Lv } from '../../../core/dig/bombs'
import { bombGeometry } from './bombModels'
import { cellX, cellZ } from './tiles'
import { hullMaterial, toonMaterial, type Shared } from './toon'

export class BombView {
  readonly group = new THREE.Group()
  private mat: THREE.ShaderMaterial
  private t = 1
  private base = 0

  constructor(readonly type: BombId, readonly lv: Lv, shared: Shared, hull: THREE.Material) {
    this.mat = toonMaterial(shared)
    const geo = bombGeometry(type, lv)
    this.group.add(new THREE.Mesh(geo, this.mat), new THREE.Mesh(geo, hull))
  }

  /** Set down on a cell, on top of a tile if there is one. */
  land(at: number, onTile: boolean, dir: Dir, aimed: boolean): void {
    this.base = onTile ? 0.44 : 0
    this.group.position.set(cellX(at), this.base, cellZ(at))
    this.turn(dir, aimed)
    this.t = 0
  }

  turn(dir: Dir, aimed: boolean): void {
    this.group.rotation.y = aimed ? -dir * (Math.PI / 2) : 0
  }

  set flash(v: number) {
    ;(this.mat.uniforms.uFlash.value as THREE.Vector3).x = v
  }

  squash(q: number): void {
    this.group.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5)
  }

  step(dt: number): boolean {
    if (this.t >= 1) return false
    this.t = Math.min(1, this.t + dt / 0.34)
    const k = this.t
    this.group.position.y = this.base + (k < 0.35 ? (1 - (k / 0.35) ** 2) * 0.5 : Math.abs(Math.sin(((k - 0.35) / 0.65) * Math.PI * 2)) * 0.07 * (1 - k))
    this.squash(k > 0.3 && k < 0.6 ? Math.sin(((k - 0.3) / 0.3) * Math.PI) * 0.18 : 0)
    return true
  }

  dispose(): void {
    this.group.removeFromParent()
    this.mat.dispose()
  }
}

export class Bombs {
  readonly group = new THREE.Group()
  readonly armed = new Map<number, BombView>()
  private hull: THREE.ShaderMaterial

  constructor(private shared: Shared) {
    this.hull = hullMaterial(shared)
  }

  make(type: BombId, lv: Lv): BombView {
    const v = new BombView(type, lv, this.shared, this.hull)
    this.group.add(v.group)
    return v
  }

  arm(at: number, type: BombId, lv: Lv, dir: Dir, aimed: boolean, onTile: boolean): void {
    this.armed.get(at)?.dispose()
    const v = this.make(type, lv)
    v.land(at, onTile, dir, aimed)
    this.armed.set(at, v)
  }

  /** Hands an armed bomb over to the blast that uses it. */
  release(at: number): BombView | null {
    const v = this.armed.get(at) ?? null
    this.armed.delete(at)
    return v
  }

  step(dt: number): boolean {
    let moving = false
    for (const v of this.armed.values()) moving = v.step(dt) || moving
    return moving
  }

  clear(): void {
    for (const v of this.armed.values()) v.dispose()
    this.armed.clear()
  }

  dispose(): void {
    this.clear()
    this.hull.dispose()
  }
}
