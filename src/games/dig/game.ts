// Turns the engine's events into the show, and fingers into engine moves. The engine state is always ahead of the
// picture; while bombs go off the board takes no input.
import * as THREE from 'three'
import { type BombId, type Dir, type Lv } from '../../core/dig/bombs'
import { levelOf, previewCoins } from '../../core/dig/blast'
import { mods } from '../../core/dig/perks'
import { SHAPE_BY_ID } from '../../core/dig/pieces'
import { fitsAnywhere, occupancy } from '../../core/dig/pit'
import { aimed, arm, canArm, explode, idle, place, previewBomb, previewPlace } from '../../core/dig/run'
import { SAND_INK, WORLD as WORLD_SIZE } from '../../core/dig/config'
import { FLOOR, VAULT } from '../../core/dig/terrain'
import type { DigEvent, RunState } from '../../core/dig/types'
import { buzz } from '../../lib/haptics'
import { playBlast } from '../../lib/sfx/blasts'
import { cue } from '../../lib/sfx/dig'
import { fxOf } from './fx/presets'
import { front, MOTIONS } from './fx/motions'
import type { BombView } from './gl/bombs'
import type { Frame } from './gl/camera'
import { rgb } from './gl/geo'
import { MARK } from './gl/floor'
import { cellX, cellZ } from './gl/tiles'
import { Stage } from './gl/stage'
import { boxOf, Tray } from './tray'
import { playTrial, trialRun } from './trial'

export interface Hooks {
  /** The engine made a move; its events are about to be shown. */
  acted: (events: DigEvent[]) => void
  /** A bomb in hand was tapped, not dragged. */
  tapped: (index: number) => void
  /** An event reached the screen: update the HUD now. */
  event: (e: DigEvent) => void
  /** A coin landed on the counter. */
  coin: (value: number) => void
  /** Everything has been shown. */
  settled: () => void
  /** The picture is busy with bombs. */
  busy: (on: boolean) => void
  /** A bomb is over the pit (true) or was put back. */
  carrying: (index: number) => void
  /** Kính lúp: what the bomb in hand would earn (−1 to hide). */
  preview: (coins: number) => void
}

type Drag =
  | { what: 'piece'; id: number; slot: number; t: number; from: THREE.Vector3; fromSize: number; pos: THREE.Vector3; at: { x: number; y: number } | null; seen: Map<number, ReturnType<typeof previewPlace>>; shown: unknown }
  | { what: 'bomb'; id: number; index: number; type: BombId; view: BombView; pos: THREE.Vector3; at: number; dir: Dir; ox: number; oz: number; sx: number; sy: number; moved: boolean; shown: number }
  | { what: 'look'; id: number }

const V = new THREE.Vector3()
const LIFT = 74

export class Game {
  readonly stage: Stage
  readonly tray: Tray
  busy = false
  locked = false
  private drag: Drag | null = null
  private pointers = new Map<number, { x: number; y: number }>()
  private pinch = 0
  /** The finger's latest position, used once a frame however often the screen reports it. */
  private fresh: { mouse: boolean; x: number; y: number } | null = null
  private lastAt = { x: 0, z: 0 }
  /** The ground grew or slid: draw it again once the show is over. */
  private stale = false

  constructor(private canvas: HTMLCanvasElement, private run: RunState, private hooks: Hooks) {
    this.stage = new Stage(canvas)
    this.tray = new Tray(this.stage)
    this.stage.onstep = (dt) => this.step(dt)
    this.stage.coins.onland = (v) => {
      cue('coin')
      this.hooks.coin(v)
    }
    this.stage.board.onpop = (k) => cue('pop', k)
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('wheel', this.wheel, { passive: false })
    window.addEventListener('pointermove', this.move)
    window.addEventListener('pointerup', this.up)
    window.addEventListener('pointercancel', this.cancel)
    this.setRun(run)
  }

  /** Loads a run as it stands (new or resumed). */
  setRun(run: RunState): void {
    this.run = run
    this.dropDrag()
    this.busy = false
    this.hooks.busy(false)
    const s = this.stage
    s.reset()
    this.stale = false
    s.setLook(run.biome)
    s.terrain.load(run.world, run.biome)
    s.board.load(run.world.ink)
    this.loadFinds()
    for (const b of run.armed) s.bombs.arm(b.at, b.type, levelOf(run, b.type), b.dir, aimed(run, b.type), run.world.ink[b.at] > 0)
    this.tray.deal(run.tray, true)
    this.checkFits()
    s.rig.fit(s.terrain.kind, true)
    s.wake()
  }

  private loadFinds(): void {
    const run = this.run
    const c = run.contracts.length ? undefined : run.contract
    this.stage.finds.reveal = mods(run).reveal
    this.stage.finds.load(run.world, c && !c.done && c.at !== undefined ? c.at : -1)
  }

  /** The việc phụ was picked: plant its flag. */
  refreshFinds(): void {
    this.loadFinds()
    this.stage.wake()
  }

  /** `band`: the page-coloured strip behind the bombs and the tray. */
  layout(band: Stage['band'], frame: Frame, tray: { x: number; y: number; w: number; h: number }): void {
    this.tray.layout(tray.x, tray.y, tray.w, tray.h)
    this.stage.band = band
    this.stage.resize(frame)
  }

  orbit(on: boolean): void {
    this.locked = on
    this.stage.rig.orbit(on)
    this.stage.wake()
  }

  private checkFits(): void {
    const occ = occupancy(this.run.world, this.run.armed)
    this.tray.dim = this.run.tray.map((p) => !!p && !fitsAnywhere(occ, WORLD_SIZE, SHAPE_BY_ID.get(p.id)!.cells))
    this.tray.touch()
  }

  // ---- events ----

  explode(): boolean {
    if (this.busy || this.locked) return false
    const events = explode(this.run)
    if (events) this.play(events)
    return !!events
  }

  /** Show events one after another; each says how long the next must wait. */
  play(events: DigEvent[]): void {
    this.hooks.acted(events)
    if (events.some((e) => e.e === 'exploded')) {
      this.busy = true
      this.hooks.busy(true)
    }
    const next = (k: number): void => {
      if (k >= events.length) {
        if (this.busy && events.some((e) => e.e === 'exploded')) {
          this.busy = false
          this.hooks.busy(false)
        }
        this.settle()
        this.checkFits()
        this.hooks.settled()
        this.stage.wake()
        return
      }
      const wait = this.show(events[k], events[k + 1])
      if (wait > 0) this.stage.at(wait, () => next(k + 1))
      else next(k + 1)
    }
    next(0)
    this.stage.wake()
  }

  /** Plays the "Đo máy" script on a board of its own, then puts the player's run back untouched. */
  trial(ids: string[]): Promise<void> {
    const { run, hooks } = this
    const quiet = () => {}
    this.hooks = { acted: quiet, tapped: quiet, event: quiet, coin: quiet, settled: quiet, busy: quiet, carrying: quiet, preview: quiet }
    const board = trialRun(ids)
    this.setRun(board)
    return new Promise((ok) => {
      playTrial(this.stage, board, (events) => this.play(events), () => {
        this.hooks = hooks
        this.setRun(run)
        ok()
      })
    })
  }

  private settle(): void {
    const s = this.stage
    if (this.stale) {
      this.stale = false
      s.terrain.load(this.run.world)
      s.terrain.tiles(s.board.ink)
    }
    this.loadFinds()
  }

  /** A puff of dust where something shifted. */
  private dust(i: number, size = 0.4): void {
    this.stage.smoke.puff(cellX(i), 0.25, cellZ(i), { size, life: 0.6, palette: 'dust', burn: 0.001, vy: 0.7 })
  }

  private found(e: Extract<DigEvent, { e: 'found' }>): void {
    const s = this.stage
    const x = cellX(e.at)
    const z = cellZ(e.at)
    this.stage.finds.take(e.at)
    if (e.what === 'spring') cue('splash')
    else if (e.what === 'fossil') cue('fossil')
    else if (e.what === 'hollow') cue('arm')
    else cue('chest')
    const tone: [string, string] = e.what === 'spring' ? ['#dff8ff', '#4ac0ff'] : e.what === 'hollow' ? ['#ffd9a0', '#ff7a3a'] : ['#fff6c0', '#ffc23a']
    s.flat.spawn('ring', x, 0.08, z, e.what === 'spring' ? 4 : 2, 0.55, tone[0], tone[1], 0.2)
    s.sparks.burst(x, 0.5, z, this.run.world.find[e.at] === VAULT ? 26 : 16, 7)
    this.lastAt = { x, z }
  }

  private show(e: DigEvent, after?: DigEvent): number {
    const s = this.stage
    const run = this.run
    let wait = 0
    if (e.e === 'placed') {
      s.board.place(e.cells, e.ink)
      this.tray.pieces[e.slot] = null
      this.tray.touch()
      this.checkFits()
      cue('place')
      buzz('place')
      wait = after?.e === 'cleared' ? 0.13 : 0
    } else if (e.e === 'cleared') {
      const delay = new Map<number, number>()
      for (const r of e.runs) r.forEach((i, k) => delay.set(i, Math.min(delay.get(i) ?? 9, k * 0.032)))
      const inked = e.cells.filter((c) => c.ink)
      s.board.sweep(inked, (i) => delay.get(i) ?? 0)
      const mid = e.cells[Math.floor(e.cells.length / 2)]
      this.lastAt = { x: cellX(mid.i), z: cellZ(mid.i) }
      cue('clear', e.combo)
      buzz('clear')
      if (e.runs.length > 1 || e.combo > 2) s.rig.hit(0.16, 0.006)
      wait = after?.e === 'exploded' ? 0.2 : 0.05
    } else if (e.e === 'armed') {
      s.bombs.arm(e.at, e.type, levelOf(run, e.type), e.dir, aimed(run, e.type), s.board.ink[e.at] > 0)
      s.at(0.12, () => {
        cue('arm')
        s.smoke.puff(cellX(e.at), 0.1, cellZ(e.at) + 0.3, { size: 0.18, life: 0.35, palette: 'dust', burn: 0.001, vz: 1.2 })
        s.rig.hit(0.14, 0)
      })
      wait = after?.e === 'exploded' || after?.e === 'cleared' ? 0.4 : 0
    } else if (e.e === 'exploded') {
      const base = fxOf(e.shape)
      // Ngòi kép: the second blast is the same one, smaller
      const fx = e.echo ? { ...base, windup: 0.08, stop: 0, shake: base.shake * 0.4, kick: 0, flash: 0, ripple: 0, puff: base.puff * 0.7 } : base
      for (const [m] of e.bounces ?? []) s.at(fx.windup, () => s.flat.spawn('star', cellX(m), 0.7, cellZ(m), 1.6, 0.25, '#bfffe8', '#3fe0d0'))
      const view = s.bombs.release(e.at) ?? s.bombs.make(e.type, e.lv)
      if (view.group.position.lengthSq() === 0) view.group.position.set(cellX(e.at), 0, cellZ(e.at))
      const t = MOTIONS[fx.motion](s, e, fx, view)
      this.lastAt = { x: cellX(e.at), z: cellZ(e.at) }
      s.at(t.impact, () => buzz('clear'))
      s.at(Math.max(t.impact + 0.25, t.next), () => s.rig.fit(s.terrain.kind))
      wait = after?.e === 'exploded' ? t.next : t.end
    } else if (e.e === 'coins') {
      if (e.from === 'streak' || e.from === 'skip') this.hooks.coin(e.amount)
      else {
        const n = Math.min(e.amount, e.from === 'line' ? 4 : 14)
        for (let k = 0; k < n; k++) {
          const v = Math.floor((e.amount * (k + 1)) / n) - Math.floor((e.amount * k) / n)
          s.coins.pop(this.lastAt.x + (Math.random() - 0.5) * 1.6, 0.3, this.lastAt.z + (Math.random() - 0.5) * 1.6, v, k * 0.045)
        }
      }
    } else if (e.e === 'dealt') {
      this.tray.deal(e.tray, true)
      this.checkFits()
    } else if (e.e === 'shovel') {
      this.tray.deal(e.tray, false)
      this.checkFits()
    } else if (e.e === 'merged') {
      for (const at of e.parts) {
        s.bombs.release(at)?.dispose()
        this.dust(at, 0.3)
        s.flat.spawn('ring', cellX(at), 0.08, cellZ(at), 1.4, 0.35, '#fff6c0', '#ffc23a')
      }
      s.bombs.arm(e.at, e.type, levelOf(run, e.type), 0, false, s.board.ink[e.at] > 0)
      s.flat.spawn('star', cellX(e.at), 0.8, cellZ(e.at), 3, 0.35, '#fff6c0', '#ffc23a')
      cue('full')
      wait = 0.45
    } else if (e.e === 'worn') {
      const [first] = e.cells
      if (first) front(s, e.cells, fxOf('phao'), cellX(first.i), cellZ(first.i))
      if (e.by === 'seep') cue('splash')
      wait = 0.1
    } else if (e.e === 'erupted') {
      const fx = fxOf('nhiet')
      for (const i of e.centres) {
        s.flat.spawn('star', cellX(i), 0.6, cellZ(i), 2.2, 0.25, '#ffe06a', '#ff5a1a')
        s.sparks.burst(cellX(i), 0.4, cellZ(i), 18, 9)
        this.dust(i, 0.5)
      }
      s.finds.cool()
      const [c] = e.centres
      if (c !== undefined) front(s, e.cells, fx, cellX(c), cellZ(c))
      playBlast(1)
      s.rig.hit(0.3, 0.02)
      wait = 0.35
    } else if (e.e === 'collapsed') {
      s.board.place([e.at], SAND_INK)
      this.dust(e.from)
      this.dust(e.at, 0.3)
      this.stale = true
      cue('sand')
      wait = 0.05
    } else if (e.e === 'regrown') {
      this.stale = true
      this.dust(e.at, 0.6)
      cue('pop', 3)
    } else if (e.e === 'found') this.found(e)
    else if (e.e === 'relic') {
      // Đá lửa sprouts ore as it is taken
      this.stale = true
      cue('relic')
      wait = 0.2
    } else if (e.e === 'charged') {
      cue(e.full ? 'full' : 'charge', e.charges)
      wait = after?.e === 'charged' ? 0.12 : 0
    }
    this.hooks.event(e)
    return wait
  }

  // ---- input ----

  /** Keyboard: point the bomb being carried. */
  turn(dir: Dir): void {
    const d = this.drag
    if (d?.what !== 'bomb') return
    this.catchUp()
    d.dir = dir
    d.ox = d.pos.x
    d.oz = d.pos.z
    this.aimBomb(d)
    this.stage.wake()
  }

  /** Keyboard: put back whatever is under the pointer. */
  cancelDrag(): void {
    const slot = this.drag?.what === 'piece' ? this.drag.slot : -1
    this.dropDrag()
    if (slot >= 0) this.tray.bounce(slot)
    this.stage.wake()
  }

  /** Levels changed in the Xưởng: armed bombs wear the new casing. */
  refreshArmed(): void {
    for (const b of this.run.armed) this.stage.bombs.arm(b.at, b.type, levelOf(this.run, b.type), b.dir, aimed(this.run, b.type), this.run.world.ink[b.at] > 0)
    this.stage.wake()
  }

  private point(e: PointerEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  private get blocked(): boolean {
    return this.busy || this.locked || !idle(this.run)
  }

  private down = (e: PointerEvent) => {
    if (e.button > 0) return
    const p = this.point(e)
    this.pointers.set(e.pointerId, p)
    if (this.pointers.size === 2 && this.drag?.what !== 'piece' && this.drag?.what !== 'bomb') {
      this.pinch = this.spread()
      return
    }
    if (this.drag) return
    const slot = this.tray.slotAt(p.x, p.y)
    if (slot >= 0 && !this.blocked) {
      const s = this.stage
      const c = this.tray.centre(slot)
      const from = s.rig.ground(c.x, c.y, 0)
      this.drag = { what: 'piece', id: e.pointerId, slot, t: 0, from, fromSize: this.tray.size(slot) * s.rig.upp, pos: from.clone(), at: null, seen: new Map(), shown: null }
      this.tray.hidden = slot
      this.tray.touch()
      cue('pick')
      this.follow(e, p)
      this.catchUp()
    } else if (slot < 0) this.drag = { what: 'look', id: e.pointerId }
    e.preventDefault()
    this.stage.wake()
  }

  /** A bomb button was pressed; the drag starts in the DOM and continues over the canvas. */
  carry(index: number, e: PointerEvent): void {
    if (this.blocked || this.drag || !this.run.inv[index]) return
    const type = this.run.inv[index]
    const view = this.stage.bombs.make(type, levelOf(this.run, type) as Lv)
    const p = this.point(e)
    const pos = this.stage.rig.ground(p.x, p.y, 0)
    this.pointers.set(e.pointerId, p)
    this.drag = { what: 'bomb', id: e.pointerId, index, type, view, pos, at: -1, dir: 0, ox: pos.x, oz: pos.z, sx: p.x, sy: p.y, moved: false, shown: -2 }
    cue('pick')
    this.hooks.carrying(index)
    this.follow(e, p)
    this.catchUp()
  }

  private move = (e: PointerEvent) => {
    const old = this.pointers.get(e.pointerId)
    if (!old) return
    const p = this.point(e)
    this.pointers.set(e.pointerId, p)
    if (this.pinch && this.pointers.size === 2) {
      const now = this.spread()
      this.stage.rig.pinch(now / this.pinch)
      this.pinch = now
    } else if (this.drag?.id === e.pointerId) {
      if (this.drag.what === 'bomb' && Math.hypot(p.x - this.drag.sx, p.y - this.drag.sy) > 8) this.drag.moved = true
      if (this.drag.what === 'look') this.stage.rig.lean(p.x - old.x, p.y - old.y)
      else this.follow(e, p)
    }
    this.stage.wake()
  }

  private follow(e: PointerEvent, p: { x: number; y: number }): void {
    this.fresh = { mouse: e.pointerType === 'mouse', x: p.x, y: p.y }
  }

  private catchUp(): void {
    const d = this.drag
    const f = this.fresh
    this.fresh = null
    if (!f || !d || d.what === 'look') return
    this.stage.rig.ground(f.x, f.y - (f.mouse ? 0 : LIFT), 0, d.pos)
    if (d.what === 'piece') this.aimPiece(d)
    else this.aimBomb(d)
  }

  private aimPiece(d: Extract<Drag, { what: 'piece' }>): void {
    const piece = this.run.tray[d.slot]
    if (!piece) return
    const b = boxOf(piece.id)
    const fx = d.pos.x + WORLD_SIZE / 2 - b.w / 2
    const fy = d.pos.z + WORLD_SIZE / 2 - b.h / 2
    // the nearest cell that fits, a little forgiving
    let best: { x: number; y: number } | null = null
    let dist = 0.85
    let plan: ReturnType<typeof previewPlace> = null
    for (let y = Math.floor(fy); y <= Math.floor(fy) + 1; y++)
      for (let x = Math.floor(fx); x <= Math.floor(fx) + 1; x++) {
        const far = Math.hypot(x - fx, y - fy)
        if (far >= dist) continue
        // the board cannot change under a drag: each spot is worked out once
        const key = y * 100 + x
        let pre = d.seen.get(key)
        if (pre === undefined) d.seen.set(key, (pre = previewPlace(this.run, d.slot, x, y)))
        if (!pre) continue
        dist = far
        best = { x, y }
        plan = pre
      }
    d.at = best
    if (plan === d.shown) return
    d.shown = plan
    this.stage.floor.ghost.value.fromArray(this.stage.inks[piece.ink - 1])
    this.stage.floor.mark(plan ? [[plan.runs.flat(), MARK.line], [plan.cells, MARK.ghost]] : [])
  }

  private aimBomb(d: Extract<Drag, { what: 'bomb' }>): void {
    const moved = Math.hypot(d.pos.x - d.ox, d.pos.z - d.oz)
    const needsDir = aimed(this.run, d.type)
    // the last stroke of the drag points the bomb
    if (moved > 0.8) {
      const dx = d.pos.x - d.ox
      const dz = d.pos.z - d.oz
      d.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0
      d.ox = d.pos.x
      d.oz = d.pos.z
    }
    d.view.turn(d.dir, needsDir)
    d.at = this.pitCell(d.pos)
    const spot = d.at < 0 ? -1 : d.at * 4 + (needsDir ? d.dir : 0)
    if (spot === d.shown) return
    d.shown = spot
    const plan = d.at >= 0 ? previewBomb(this.run, d.index, d.at, d.dir) : null
    const tint = rgb(fxOf(d.type === 'nhanban' && this.run.lastBomb ? this.run.lastBomb.id : d.type).tint)
    this.stage.shared.uMarkCol.value.set(tint[0], tint[1], tint[2])
    this.hooks.preview(plan && mods(this.run).loupe ? previewCoins(this.run, plan) : -1)
    if (!plan) return this.stage.floor.mark([])
    const cells = [...plan.hits.keys()]
    this.stage.floor.mark([[cells.filter((i) => this.run.world.kind[i] === FLOOR), MARK.clear], [cells.filter((i) => this.run.world.kind[i] !== FLOOR && plan.hits.get(i)! > 0), MARK.damage]])
  }

  /** The free pit cell under (or right beside) a point, else −1. */
  private pitCell(p: THREE.Vector3): number {
    const gx = p.x + WORLD_SIZE / 2 - 0.5
    const gy = p.z + WORLD_SIZE / 2 - 0.5
    let best = -1
    let dist = 1.25
    for (let y = Math.floor(gy) - 1; y <= Math.floor(gy) + 2; y++)
      for (let x = Math.floor(gx) - 1; x <= Math.floor(gx) + 2; x++) {
        if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) continue
        const far = Math.hypot(x - gx, y - gy)
        if (far < dist && canArm(this.run, y * WORLD_SIZE + x)) {
          dist = far
          best = y * WORLD_SIZE + x
        }
      }
    return best
  }

  private up = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return
    if (this.pinch) {
      this.pinch = 0
      this.drag = null
      this.stage.rig.release()
      this.stage.wake()
      return
    }
    this.catchUp()
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.dropDrag()
    if (d.what === 'piece') {
      const events = d.at && !this.blocked ? place(this.run, d.slot, d.at.x, d.at.y) : null
      if (events) this.play(events)
      else {
        this.tray.bounce(d.slot)
        // let go right where it was picked up: a tap, not a refusal
        if (d.t > 0.18) cue('nope')
      }
    } else if (d.what === 'bomb') {
      const events = d.moved && d.at >= 0 && !this.blocked ? arm(this.run, d.index, d.at, d.dir) : null
      if (events) this.play(events)
      else if (d.moved) cue('nope')
      else this.hooks.tapped(d.index)
    }
    this.stage.wake()
  }

  private cancel = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return
    const slot = this.drag?.what === 'piece' ? this.drag.slot : -1
    this.pinch = 0
    this.dropDrag()
    if (slot >= 0) this.tray.bounce(slot)
    this.stage.wake()
  }

  private dropDrag(): void {
    const d = this.drag
    this.drag = null
    this.tray.hidden = -1
    this.tray.touch()
    this.stage.floor.mark([])
    this.stage.held.begin()
    this.stage.held.end()
    if (d?.what === 'bomb') {
      d.view.dispose()
      this.hooks.carrying(-1)
      this.hooks.preview(-1)
    }
    if (d?.what === 'look') this.stage.rig.release()
  }

  private spread(): number {
    const [a, b] = [...this.pointers.values()]
    return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))
  }

  private wheelTimer = 0
  private wheel = (e: WheelEvent) => {
    e.preventDefault()
    this.stage.rig.pinch(Math.exp(-e.deltaY * 0.0012))
    clearTimeout(this.wheelTimer)
    this.wheelTimer = window.setTimeout(() => {
      this.stage.rig.release()
      this.stage.wake()
    }, 900)
    this.stage.wake()
  }

  /** Tray and drag animation, in real time. */
  private step(dt: number): boolean {
    this.catchUp()
    let moving = this.tray.step(dt)
    const d = this.drag
    if (d?.what === 'piece') {
      const piece = this.run.tray[d.slot]
      if (!piece) return moving
      const rising = d.t < 0.14
      d.t += dt
      const k = 1 - (1 - Math.min(1, d.t / 0.14)) ** 3
      const b = boxOf(piece.id)
      const size = d.fromSize + (1 - d.fromSize) * k
      V.copy(d.from).lerp(d.pos, k)
      const col = this.stage.inks[piece.ink - 1]
      const m = this.stage.held
      m.begin()
      for (const [x, y] of b.cells) m.add(V.x + (x + 0.5 - b.w / 2) * size, 0.95, V.z + (y + 0.5 - b.h / 2) * size, size, col)
      m.end()
      moving = rising || moving
    } else if (d?.what === 'bomb') {
      const g = d.view.group.position
      const k = 1 - Math.exp(-dt * 26)
      const dx = d.pos.x - g.x
      const dz = d.pos.z - g.z
      if (g.lengthSq() === 0) g.copy(d.pos)
      g.set(g.x + dx * k, 0.85, g.z + dz * k)
      // swings behind the finger
      d.view.group.rotation.z = Math.max(-0.4, Math.min(0.4, -dx * 0.35))
      moving = Math.abs(dx) + Math.abs(dz) > 0.01 || moving
    }
    return moving
  }


  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.down)
    this.canvas.removeEventListener('wheel', this.wheel)
    window.removeEventListener('pointermove', this.move)
    window.removeEventListener('pointerup', this.up)
    window.removeEventListener('pointercancel', this.cancel)
    clearTimeout(this.wheelTimer)
    this.stage.dispose()
  }
}
