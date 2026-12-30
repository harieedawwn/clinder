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
import { Clock } from './clock'
import { Finds } from './finds'
import { Floor } from './floor'
import { LOOKS, mood, NIGHT, tileInks } from './palette'
import { Photographer } from './photo'
import { Post, type Smoothing } from './post'
import { FRAME, Governor, LADDER, Pace, startLevel, type Detail } from './quality'
import { rehearse } from './rehearse'
import { disposeRelics } from './relicModels'
import { Soft } from './soft'
import { Terrain, type View } from './terrain'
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
  /** What the picture may cost right now (gl/quality.ts). */
  detail: Detail = LADDER[0]
  readonly governor = new Governor()
  readonly pace = new Pace()
  /** Told after each drawn frame: gap to the one before and script time (ms). The FPS panel listens here. */
  onframe: ((gap: number, cost: number) => void) | null = null
  /** Extra animation from the owner (tray, drag): returns true while it moves. */
  onstep: (dt: number) => boolean = () => false
  /** Counter position in canvas px, for coins. */
  purse = { x: 0, y: 0 }

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private trayScene = new THREE.Scene()
  private solid = toonMaterial(this.shared)
  private hull = hullMaterial(this.shared)
  private tileMat = toonMaterial(this.shared, true)
  private soft: Soft
  private pinned = false
  private pixelsStale = true
  private view: View = { x0: 0, x1: 0, z0: 0, z1: 0 }
  readonly photos: Photographer
  private tileGeo = tileGeometry()
  /** Page-coloured strip the tray lies on. */
  private strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: NIGHT, depthWrite: false, depthTest: false }))
  band = { x: 0, y: 0, w: 0, h: 0 }
  private frame: Frame = { w: 1, h: 1, top: 0, bottom: 0, left: 0, right: 0 }
  private clock = new Clock()
  private raf = 0
  private last = 0
  private light = { t: 1, life: 1, peak: 0 }
  private lost = false
  private movers: { step: (dt: number) => boolean }[]

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.autoClear = false
    this.renderer.setClearColor(0, 0)
    this.renderer.info.autoReset = false
    this.photos = new Photographer(this.renderer, this.shared, this.solid, this.hull)
    this.soft = new Soft(this.smoke.group)
    this.debris = new Debris(this.shared, (x, z) => this.terrain.groundAt(x, z))
    this.coins = new Coins(this.shared, (x, z) => this.terrain.groundAt(x, z))
    this.board = new Board(this.tileGeo, this.tileMat, () => this.inks, (i, on) => this.terrain.setTile(i, on))
    this.held = new TileMesh(this.tileGeo, this.tileMat, 8)
    this.tray = new TileMesh(this.tileGeo, this.tileMat, 24)
    this.finds = new Finds(this.solid, this.hull, this.terrain)
    this.scene.add(this.floor.group, this.terrain.group, this.finds.group, this.board.mesh.group, this.bombs.group, this.held.group, this.debris.group, this.soft.quad, this.sparks.mesh, this.flat.group, this.coins.mesh)
    this.movers = [this.terrain, this.board, this.bombs, this.debris, this.smoke, this.sparks, this.coins]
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
    this.clock.at(delay, fn)
    this.wake()
  }

  /** Hit-stop: the world holds its breath for `ms` of real time. */
  hold(ms: number): void {
    if (!this.reduced) this.clock.hold(ms)
  }

  slow(scale: number, seconds: number): void {
    if (!this.reduced) this.clock.slow(scale, seconds)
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
      this.pace.rest()
      this.raf = requestAnimationFrame(this.tick)
    }
  }

  private tick = (now: number) => {
    this.raf = 0
    if (!this.pace.take(now)) {
      this.raf = requestAnimationFrame(this.tick)
      return
    }
    const gap = this.last ? now - this.last : FRAME
    this.last = now
    const started = performance.now()
    const alive = this.update(Math.min(gap, 50) / 1000)
    this.draw()
    const cost = performance.now() - started
    frames.drawn++
    if (frames.cost.length < 4000) frames.cost.push(cost)
    this.onframe?.(gap, cost)
    if (!alive) return
    if (!this.pinned && this.governor.frame(gap, this.pace.allowed)) this.useLevel()
    this.raf = requestAnimationFrame(this.tick)
  }

  private useLevel(): void {
    const before = this.detail
    this.detail = LADDER[this.governor.level]
    this.debris.outlines = this.detail.chunkLines
    // resizing wipes the canvas: it waits for the next draw
    if (before.scale !== this.detail.scale || before.soft !== this.detail.soft) this.pixelsStale = true
  }

  /** Fixes the level by hand (tests, screenshots). */
  setLevel(level: number): void {
    this.pinned = true
    this.governor.level = level
    this.useLevel()
  }

  private update(real: number): boolean {
    const dt = this.clock.step(real)
    let alive = this.clock.busy
    const l = this.light
    if (l.t < l.life) {
      l.t += dt
      // steps, not a fade: it is drawn light
      const k = Math.min(1, l.t / l.life)
      this.shared.uBlast.value.w = k >= 1 ? 0 : l.peak * (k < 0.25 ? 1 : k < 0.5 ? 0.72 : k < 0.75 ? 0.42 : 0.2)
      alive = true
    }
    alive = this.rig.step(this.clock.slowing ? real * 0.6 : real) || alive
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
    this.terrain.reveal(this.rig.see(this.view))
    this.shared.uFall.value = 1 - (tall.value - 1) * 1.1
    this.rig.lens(this.purse.x, this.purse.y, this.coins.target)
    this.shared.uLine.value = Math.min(0.045, this.rig.upp * 1.5)
    for (const s of this.movers) alive = s.step(dt) || alive
    alive = this.flat.step(dt, this.rig.cam.quaternion) || alive
    alive = this.post.step(dt, real) || alive
    alive = this.onstep(real) || alive
    return alive
  }

  private get smoothing(): Smoothing {
    return this.sharp >= 1.75 ? 'none' : this.detail.extras ? 'multi' : 'fast'
  }

  private world = () => {
    this.renderer.render(this.scene, this.rig.cam)
    // where edges are smoothed the tray must go through the same pass
    if (this.smoothing !== 'none') this.drawTray()
  }

  private draw(): void {
    if (this.lost) return
    const r = this.renderer
    if (this.pixelsStale) this.setPixels()
    r.info.reset()
    this.soft.paint(r, this.rig.cam, this.smoke.showing)
    r.setRenderTarget(null)
    r.clear()
    this.post.draw(r, this.world, this.smoothing, this.detail.extras)
    if (this.smoothing === 'none') this.drawTray()
    this.post.drawFlash(r)
  }

  private drawTray(): void {
    if (this.rig.orbiting) return
    const r = this.renderer
    const s = this.shared
    const line = s.uLine.value
    const dim = s.uDim.value
    const blast = s.uBlast.value.w
    r.clearDepth()
    s.uCast.value = s.uDim.value = s.uBlast.value.w = 0
    r.render(this.trayScene, this.trayCam)
    s.uCast.value = 1
    s.uLine.value = line
    s.uDim.value = dim
    s.uBlast.value.w = blast
  }

  /** One step by hand, drawn or not. */
  play(real: number, show = true): void {
    this.update(real)
    if (show) this.draw()
  }

  /** Call once the canvas has its size and is still hidden. */
  rehearse(): void {
    if (this.lost) return
    const ms = rehearse(this)
    if (!this.pinned) {
      this.governor.level = startLevel(ms)
      this.useLevel()
    }
    this.wake()
  }

  /** Nothing loose in the air, no light left. */
  settle(): void {
    this.light.t = this.light.life
    this.shared.uBlast.value.w = 0
    for (const p of [this.debris, this.smoke, this.sparks, this.coins, this.flat, this.post]) p.clear()
  }

  // ---- size and theme ----

  resize(frame: Frame): void {
    this.frame = frame
    this.pixelsStale = true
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

  /** Pixels per CSS px at full resolution. */
  get sharp(): number {
    return Math.min(window.devicePixelRatio || 1, 2)
  }

  private setPixels(): void {
    this.pixelsStale = false
    const ratio = this.sharp * this.detail.scale
    if (this.renderer.getPixelRatio() !== ratio) this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.frame.w, this.frame.h, false)
    this.soft.resize(this.frame.w * ratio * this.detail.soft, this.frame.h * ratio * this.detail.soft)
  }

  get context(): WebGLRenderingContext | WebGL2RenderingContext {
    return this.renderer.getContext()
  }

  /** What the last frame asked of the GPU. */
  get load(): { calls: number; triangles: number } {
    return this.renderer.info.render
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

  /** A bomb alone on a clear background, seen from `yaw`. */
  pixels(id: BombId, lv: Lv, px: number, yaw = id === 'khoan' ? -0.9 : 0.25): ImageData {
    return this.photos.shoot(bombGeometry(id, lv), px, yaw)
  }

  /** Puts everything loose away (new run). */
  reset(): void {
    this.clock.reset()
    this.shared.uDim.value = 0
    this.debris.well = null
    this.rig.cinema(null)
    this.finds.cool()
    this.bombs.clear()
    this.settle()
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
    this.soft.dispose()
    this.photos.dispose()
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
