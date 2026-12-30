// The picture and its clock. Owns the renderer, everything in the scene, and a loop that runs only while something moves.
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import type { BombId, Lv } from '../../../core/dig/bombs'
import { Coins, Debris, Sparks } from '../fx/debris'
import { Flat } from '../fx/flat'
import { Smoke } from '../fx/smoke'
import { bombGeometry, disposeBombs } from './bombModels'
import { Bombs } from './bombs'
import { Rig, type Frame } from './camera'
import { Finds } from './finds'
import { Floor } from './floor'
import { LOOKS, mood, NIGHT, tileInks } from './palette'
import { Post } from './post'
import { disposeRelics } from './relicModels'
import { Terrain } from './terrain'
import { Board, tileGeometry, TileMesh } from './tiles'
import { hullMaterial, makeShared, toonMaterial } from './toon'

THREE.ColorManagement.enabled = false

/** For tests: frames drawn, and the script time each one took (ms). */
export const frames = { drawn: 0, cost: [] as number[] }

export class Stage {
  readonly shared = makeShared()
  readonly rig = new Rig()
  readonly terrain = new Terrain(this.shared)
  readonly floor = new Floor(this.shared)
  readonly finds: Finds
  readonly bombs = new Bombs(this.shared)
  readonly smoke = new Smoke(this.shared)
  readonly flat = new Flat()
  readonly sparks = new Sparks()
  readonly debris: Debris
  readonly coins: Coins
  readonly board: Board
  /** The piece under the finger, in the world. */
  readonly held: TileMesh
  readonly post = new Post()
  readonly tray: TileMesh
  readonly trayCam = new THREE.OrthographicCamera()
  inks: [number, number, number][] = tileInks(false)
  reduced = false
  /** 2 = everything, 1 = fewer pixels and particles, 0 = also no debris outlines. */
  quality = 2
  /** Extra animation from the owner (tray, drag): returns true while it moves. */
  onstep: (dt: number) => boolean = () => false
  /** Counter position in canvas px, for coins. */
  purse = { x: 0, y: 0 }

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private trayScene = new THREE.Scene()
  private solid = toonMaterial(this.shared)
  private hull = hullMaterial(this.shared)
  private tileGeo = tileGeometry()
  /** Page-coloured strip the tray lies on. */
  private strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: NIGHT, depthWrite: false, depthTest: false }))
  band = { x: 0, y: 0, w: 0, h: 0 }
  private frame: Frame = { w: 1, h: 1, top: 0, bottom: 0, left: 0, right: 0 }
  private queue: { t: number; fn: () => void }[] = []
  private time = 0
  private freeze = 0
  private slowed = { scale: 1, left: 0 }
  private raf = 0
  private last = 0
  private light = { t: 1, life: 1, peak: 0 }
  private probe = { n: 0, sum: 0 }
  private lost = false

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.autoClear = false
    this.renderer.setClearColor(0, 0)
    // cheap phones start one step down; the frame probe takes it from there
    if ((navigator.hardwareConcurrency ?? 8) <= 4) this.quality = 1
    this.debris = new Debris(this.shared, (x, z) => this.terrain.groundAt(x, z))
    this.coins = new Coins(this.shared, (x, z) => this.terrain.groundAt(x, z))
    this.board = new Board(this.tileGeo, { solid: this.solid, hull: this.hull }, () => this.inks, (i, on) => this.terrain.setTile(i, on))
    this.held = new TileMesh(this.tileGeo, this.solid, this.hull, 8)
    this.tray = new TileMesh(this.tileGeo, this.solid, this.hull, 24)
    this.finds = new Finds(this.solid, this.hull, this.terrain)
    this.scene.add(this.floor.group, this.terrain.group, this.finds.group, this.board.mesh.group, this.bombs.group, this.held.group, this.debris.group, this.smoke.group, this.sparks.mesh, this.flat.group, this.coins.mesh)
    this.strip.renderOrder = -1
    this.trayScene.add(this.strip, this.tray.group)
    canvas.addEventListener('webglcontextlost', this.onlost)
    canvas.addEventListener('webglcontextrestored', this.onback)
  }

  private onlost = (e: Event) => {
    e.preventDefault()
    this.lost = true
  }
  private onback = () => {
    this.lost = false
    this.wake()
  }

  get size(): { w: number; h: number } {
    return this.frame
  }

  // ---- clock ----

  /** Run `fn` after `delay` seconds of game time (hit-stop and slow motion stretch it). */
  at(delay: number, fn: () => void): void {
    this.queue.push({ t: this.time + delay, fn })
    this.wake()
  }

  /** Hit-stop: the world holds its breath for `ms` of real time. */
  hold(ms: number): void {
    if (!this.reduced) this.freeze = Math.max(this.freeze, ms / 1000)
  }

  slow(scale: number, seconds: number): void {
    if (!this.reduced) this.slowed = { scale, left: seconds }
  }

  /** Light thrown on the ground by a blast, fading over `life`. */
  flare(x: number, z: number, radius: number, color: readonly number[], life: number, peak = 1): void {
    this.shared.uBlast.value.set(x, z, radius, peak)
    this.shared.uBlastCol.value.set(color[0], color[1], color[2])
    this.light = { t: 0, life, peak }
  }

  wake(): void {
    if (!this.raf && !this.manual) {
      this.last = 0
      this.raf = requestAnimationFrame(this.tick)
    }
  }

  private tick = (now: number) => {
    this.raf = 0
    const gap = this.last ? now - this.last : 16.7
    this.last = now
    const started = performance.now()
    const alive = this.update(Math.min(gap, 50) / 1000)
    this.draw()
    frames.drawn++
    if (frames.cost.length < 4000) frames.cost.push(performance.now() - started)
    if (alive) {
      this.measure(gap)
      this.raf = requestAnimationFrame(this.tick)
    }
  }

  /** Drops detail when the last second of motion ran slow. */
  private measure(gap: number): void {
    if (gap > 250) return
    this.probe.n++
    this.probe.sum += gap
    if (this.probe.n < 40) return
    const mean = this.probe.sum / this.probe.n
    this.probe = { n: 0, sum: 0 }
    if (mean > 21 && this.quality > 0) {
      this.quality--
      this.debris.outlines = this.quality > 0
      this.setPixels()
    }
  }

  private update(real: number): boolean {
    let dt = real
    if (this.freeze > 0) {
      this.freeze -= real
      dt = 0
    } else if (this.slowed.left > 0) {
      this.slowed.left -= real
      dt *= this.slowed.scale
    }
    this.time += dt
    let alive = this.freeze > 0
    // due callbacks in order; they may add more
    for (;;) {
      let next = -1
      for (let k = 0; k < this.queue.length; k++) if (this.queue[k].t <= this.time && (next < 0 || this.queue[k].t < this.queue[next].t)) next = k
      if (next < 0) break
      this.queue.splice(next, 1)[0].fn()
    }
    alive = this.queue.length > 0 || alive
    const l = this.light
    if (l.t < l.life) {
      l.t += dt
      // steps, not a fade: it is drawn light
      const k = Math.min(1, l.t / l.life)
      this.shared.uBlast.value.w = k >= 1 ? 0 : l.peak * (k < 0.25 ? 1 : k < 0.5 ? 0.72 : k < 0.75 ? 0.42 : 0.2)
      alive = true
    }
    alive = this.rig.step(this.slowed.left > 0 ? real * 0.6 : real) || alive
    const tall = this.shared.uTall
    const to = this.rig.orbiting ? 1.6 : 1
    if (Math.abs(to - tall.value) > 0.002) {
      tall.value += (to - tall.value) * (1 - Math.exp(-real * 3))
      alive = true
    }
    // the stage light widens with the pit and lifts for the crater view
    const pit = this.rig.pit
    const u = this.shared.uPit.value
    const k = 1 - Math.exp(-real * 4)
    const gap = Math.abs(pit.x - u.x) + Math.abs(pit.z - u.y) + Math.abs(pit.hx - u.z) + Math.abs(pit.hz - u.w)
    if (gap > 0.01) {
      u.set(u.x + (pit.x - u.x) * k, u.y + (pit.z - u.y) * k, u.z + (pit.hx - u.z) * k, u.w + (pit.hz - u.w) * k)
      alive = true
    }
    this.terrain.reveal(this.rig.reachOnGround() + 3)
    this.shared.uFall.value = 1 - (tall.value - 1) * 1.1
    this.rig.lens(this.purse.x, this.purse.y, this.coins.target)
    this.shared.uLine.value = Math.min(0.045, this.rig.upp * 1.5)
    for (const s of [this.terrain, this.board, this.bombs, this.debris, this.smoke, this.sparks, this.coins]) alive = s.step(dt) || alive
    alive = this.flat.step(dt, this.rig.cam.quaternion) || alive
    alive = this.post.step(dt, real) || alive
    alive = this.onstep(real) || alive
    return alive
  }

  private draw(): void {
    if (this.lost) return
    const r = this.renderer
    r.setRenderTarget(null)
    r.clear()
    this.post.draw(r, () => r.render(this.scene, this.rig.cam), this.quality === 2)
    if (!this.rig.orbiting) {
      r.clearDepth()
      const s = this.shared
      const keep = [s.uLine.value, s.uDim.value, s.uBlast.value.w]
      s.uCast.value = s.uDim.value = s.uBlast.value.w = 0
      s.uLine.value = 1.3
      r.render(this.trayScene, this.trayCam)
      s.uCast.value = 1
      ;[s.uLine.value, s.uDim.value, s.uBlast.value.w] = keep
    }
    this.post.drawFlash(r)
  }

  /** Build every shader up front, so the first blast does not hitch. */
  warm(): void {
    for (const kind of ['ring', 'star', 'glow'] as const) this.flat.spawn(kind, 0, 0, 0, 0.01, 0, '#ffffff', '#ffffff')
    this.renderer.compile(this.scene, this.rig.cam)
    this.flat.clear()
  }

  // ---- size and theme ----

  resize(frame: Frame): void {
    this.frame = frame
    this.setPixels()
    this.rig.resize(frame)
    const c = this.trayCam
    // one unit = one CSS px, seen from the same angle as the world
    Object.assign(c, { left: -frame.w / 2, right: frame.w / 2, top: frame.h / 2, bottom: -frame.h / 2, near: 1, far: 4000 })
    const p = this.rig.pitch
    c.position.set(0, Math.sin(p) * 2000, Math.cos(p) * 2000)
    c.lookAt(0, 0, 0)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    const b = this.band
    this.strip.visible = b.w > 0
    this.strip.scale.set(b.w, b.h, 1)
    this.strip.quaternion.copy(c.quaternion)
    this.trayPoint(b.x + b.w / 2, b.y + b.h / 2, this.strip.position)
    this.wake()
  }

  private setPixels(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1.25, 1.5, 2][this.quality]))
    this.renderer.setSize(this.frame.w, this.frame.h, false)
  }

  /** Canvas px → a point on the tray camera's plane. */
  trayPoint(px: number, py: number, out: THREE.Vector3): THREE.Vector3 {
    const p = this.rig.pitch
    const y = this.frame.h / 2 - py
    return out.set(px - this.frame.w / 2, y * Math.cos(p), -y * Math.sin(p))
  }

  retheme(dark: boolean): void {
    const m = mood(dark)
    this.shared.uShade.value.fromArray(m.shade)
    this.shared.uWarm.value.fromArray(m.warm)
    this.shared.uGain.value = m.gain
    this.floor.ground.value = m.ground
    this.inks = tileInks(dark)
    this.board.retheme()
    this.wake()
  }

  /** The colours of a mine: floor, night and the dark far from the pit. The terrain takes them when it loads. */
  setLook(biome: BiomeId): void {
    const look = LOOKS[biome]
    this.floor.setLook(look)
    ;(this.strip.material as THREE.MeshBasicMaterial).color.set(look.night)
    this.shared.uFar.value.set(...look.far)
    this.wake()
  }

  /** A bomb drawn alone, for buttons and cards. */
  portrait(id: BombId, lv: Lv, px = 160): string {
    const c = document.createElement('canvas')
    c.width = c.height = px
    c.getContext('2d')!.putImageData(this.pixels(id, lv, px), 0, 0)
    return c.toDataURL()
  }

  /** The same picture seen from `yaw`, for the turntable of Sổ mỏ. */
  pixels(id: BombId, lv: Lv, px: number, yaw = id === 'khoan' ? -0.9 : 0.25): ImageData {
    return this.photo(bombGeometry(id, lv), px, yaw)
  }

  /** Any object alone on a clear background. */
  photo(geo: THREE.BufferGeometry, px: number, yaw = 0.3): ImageData {
    const rt = new THREE.WebGLRenderTarget(px, px, { samples: 4 })
    const scene = new THREE.Scene()
    const g = new THREE.Group()
    g.add(new THREE.Mesh(geo, this.solid), new THREE.Mesh(geo, this.hull))
    g.rotation.y = yaw
    scene.add(g)
    geo.computeBoundingBox()
    const b = geo.boundingBox!
    // wide enough for any angle
    const wide = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z))
    const r = Math.max((b.max.y - b.min.y) * 0.6, wide * 1.04)
    const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 20)
    const y = (b.max.y + b.min.y) / 2
    cam.position.set(0, y + 3.2, 5)
    cam.lookAt(0, y, 0)
    const s = this.shared
    const keep = [s.uLine.value, s.uDim.value, s.uBlast.value.w]
    s.uCast.value = s.uDim.value = s.uBlast.value.w = 0
    s.uLine.value = 0.022
    this.renderer.setRenderTarget(rt)
    this.renderer.clear()
    this.renderer.render(scene, cam)
    const buf = new Uint8Array(px * px * 4)
    this.renderer.readRenderTargetPixels(rt, 0, 0, px, px, buf)
    this.renderer.setRenderTarget(null)
    s.uCast.value = 1
    ;[s.uLine.value, s.uDim.value, s.uBlast.value.w] = keep
    rt.dispose()
    const img = new ImageData(px, px)
    for (let row = 0; row < px; row++) img.data.set(buf.subarray((px - 1 - row) * px * 4, (px - row) * px * 4), row * px * 4)
    return img
  }

  /** Puts everything loose away (new run). */
  reset(): void {
    this.queue = []
    this.freeze = 0
    this.slowed.left = 0
    this.shared.uDim.value = 0
    this.shared.uBlast.value.w = 0
    this.light.t = this.light.life
    this.debris.well = null
    this.rig.cinema(null)
    this.finds.cool()
    this.bombs.clear()
    for (const p of [this.debris, this.smoke, this.sparks, this.coins, this.flat]) p.clear()
  }

  // ---- tests and screenshots ----

  manual = false
  /** Steps the clock by hand in 1/60 s slices and draws the last one. */
  advance(ms: number): void {
    this.manual = true
    cancelAnimationFrame(this.raf)
    this.raf = 0
    for (let t = 0; t < ms; t += 1000 / 60) this.update(1 / 60)
    this.draw()
  }

  get running(): boolean {
    return this.raf !== 0
  }

  dispose(): void {
    cancelAnimationFrame(this.raf)
    this.manual = true
    this.canvas.removeEventListener('webglcontextlost', this.onlost)
    this.canvas.removeEventListener('webglcontextrestored', this.onback)
    this.terrain.dispose()
    this.finds.dispose()
    this.floor.dispose()
    this.bombs.dispose()
    this.flat.dispose()
    this.post.dispose()
    this.board.mesh.dispose()
    this.held.dispose()
    this.tray.dispose()
    this.tileGeo.dispose()
    disposeBombs()
    disposeRelics()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
