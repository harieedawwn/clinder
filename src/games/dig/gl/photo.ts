// Takes pictures of single objects (buttons, cards, turntables) with the game's own renderer.
import * as THREE from 'three'
import type { Shared } from './toon'

export class Photographer {
  private scene = new THREE.Scene()
  private turn = new THREE.Group()
  private solid = new THREE.Mesh()
  private hull = new THREE.Mesh()
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
  /** One target per size: turntables ask thirty times a second. */
  private targets = new Map<number, { rt: THREE.WebGLRenderTarget; buf: Uint8Array }>()

  constructor(private renderer: THREE.WebGLRenderer, private shared: Shared, solid: THREE.Material, hull: THREE.Material) {
    this.solid.material = solid
    this.hull.material = hull
    this.turn.add(this.solid, this.hull)
    this.scene.add(this.turn)
  }

  shoot(geo: THREE.BufferGeometry, px: number, yaw = 0.3): ImageData {
    let t = this.targets.get(px)
    if (!t) this.targets.set(px, (t = { rt: new THREE.WebGLRenderTarget(px, px, { samples: 4 }), buf: new Uint8Array(px * px * 4) }))
    const { rt, buf } = t
    this.solid.geometry = this.hull.geometry = geo
    this.turn.rotation.y = yaw
    if (!geo.boundingBox) geo.computeBoundingBox()
    const b = geo.boundingBox!
    // wide enough for any angle
    const wide = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z))
    const r = Math.max((b.max.y - b.min.y) * 0.6, wide * 1.04)
    const cam = this.cam
    Object.assign(cam, { left: -r, right: r, top: r, bottom: -r })
    cam.updateProjectionMatrix()
    const y = (b.max.y + b.min.y) / 2
    cam.position.set(0, y + 3.2, 5)
    cam.lookAt(0, y, 0)
    const s = this.shared
    const keep = [s.uLine.value, s.uDim.value, s.uBlast.value.w]
    s.uCast.value = s.uDim.value = s.uBlast.value.w = 0
    s.uLine.value = 0.022
    this.renderer.setRenderTarget(rt)
    this.renderer.clear()
    this.renderer.render(this.scene, cam)
    this.renderer.readRenderTargetPixels(rt, 0, 0, px, px, buf)
    this.renderer.setRenderTarget(null)
    s.uCast.value = 1
    ;[s.uLine.value, s.uDim.value, s.uBlast.value.w] = keep
    const img = new ImageData(px, px)
    for (let row = 0; row < px; row++) img.data.set(buf.subarray((px - 1 - row) * px * 4, (px - row) * px * 4), row * px * 4)
    return img
  }

  dispose(): void {
    for (const t of this.targets.values()) t.rt.dispose()
    this.targets.clear()
  }
}
