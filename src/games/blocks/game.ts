// Board controller: owns the canvas, pointer drag, and the animation loop (rAF only while something moves).
import { canPlace, lineCount, N, wouldClear } from '../../core/blocks/board'
import type { TrayPiece } from '../../core/blocks/dealer'
import { size } from '../../core/blocks/pieces'
import { placePiece, type MoveResult, type RunState } from '../../core/blocks/run'
import * as draw from './draw'
import { clearEnd, drawClear, drawDrop, dropEnd, T, type Clear, type Drop } from './fx'
import { layout, type Layout } from './layout'
import { clamp01, easeInOut, easeOut, lerp } from './motion'
import { readTheme, type Theme } from './palette'

export interface GameEvents {
  pick(): void
  invalid(): void
  /** Logic already applied; visuals follow. */
  move(r: MoveResult): void
}

interface Drag { slot: number; px: number; py: number; lift: number; start: number; from: { x: number; y: number; s: number } }
interface Back { slot: number; from: { x: number; y: number; s: number }; start: number }

/** Counts rAF callbacks (idle check: must stay flat while nothing moves). */
export const frameCounter = { n: 0 }

export class Game {
  private g: CanvasRenderingContext2D
  private L!: Layout
  private theme: Theme
  private raf = 0
  private drag: Drag | null = null
  private drops: Drop[] = []
  private clears: Clear[] = []
  private backs: Back[] = []
  private trayIn = { start: -1e9 }
  private shakeAt = -1e9
  private gridInk = 0
  reduced = false
  /** Test hook: paint a fixed moment (ms, performance.now clock). */
  debugNow: number | null = null
  lastDropAt = 0

  constructor(private canvas: HTMLCanvasElement, public run: RunState, private ev: GameEvents) {
    this.g = canvas.getContext('2d')!
    this.theme = readTheme()
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointermove', this.moveP)
    canvas.addEventListener('pointerup', this.up)
    canvas.addEventListener('pointercancel', this.cancel)
  }

  destroy(): void {
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointerdown', this.down)
    this.canvas.removeEventListener('pointermove', this.moveP)
    this.canvas.removeEventListener('pointerup', this.up)
    this.canvas.removeEventListener('pointercancel', this.cancel)
  }

  resize(w: number, h: number): void {
    const dpr = Math.min(3, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.L = layout(w, h)
    this.kick()
  }

  retheme(): void {
    this.theme = readTheme()
    this.kick()
  }

  /** New run or tray from outside (restart, tools): redraw, slide the tray in. */
  setRun(run: RunState, dealt = true): void {
    this.run = run
    this.drag = null
    this.drops = []
    this.clears = []
    this.backs = []
    if (dealt) this.trayIn.start = performance.now()
    this.kick()
  }

  /** Request one frame; the loop keeps going only while an animation is running. */
  kick = (): void => {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number): void => {
    this.raf = 0
    frameCounter.n++
    if (this.debugNow !== null) now = this.debugNow
    if (!this.L) return
    this.paint(now)
    if (this.busy(now)) this.kick()
  }

  private busy(now: number): boolean {
    this.drops = this.drops.filter((d) => now < dropEnd(d, this.reduced) + 16)
    this.clears = this.clears.filter((c) => now < clearEnd(c) + 16)
    this.backs = this.backs.filter((b) => now < b.start + T.back + 16)
    const pickRamp = this.drag && now < this.drag.start + T.pick + 16
    const trayRamp = now < this.trayIn.start + T.trayIn + 2 * T.stagger + 16
    const shake = now < this.shakeAt + T.shake + 16
    return !!(this.drops.length || this.clears.length || this.backs.length || pickRamp || trayRamp || shake)
  }

  // ---------- geometry ----------

  private slotPos(slot: number, p: TrayPiece, s: number): { x: number; y: number; s: number } {
    const r = this.L.slots[slot]
    const [w, h] = size(p.cells)
    return { x: r.x + (r.w - w * s) / 2, y: r.y + (r.h - h * s) / 2, s }
  }

  /** Where the dragged piece is drawn now. */
  private dragPos(now: number): { x: number; y: number; s: number } {
    const d = this.drag!
    const p = this.run.tray[d.slot]!
    const [w, h] = size(p.cells)
    const s = this.L.c * 1.05
    const x = d.px - (w * s) / 2
    const y = d.py - d.lift - h * s + (d.lift ? s / 2 : (h * s) / 2)
    const k = this.reduced ? 1 : easeOut(clamp01((now - d.start) / T.pick))
    return { x: lerp(d.from.x, x, k), y: lerp(d.from.y, y, k), s: lerp(d.from.s, s, k) }
  }

  /** Grid cell the dragged piece would land on, or null. */
  private target(): [number, number] | null {
    const d = this.drag
    if (!d) return null
    const p = this.run.tray[d.slot]!
    const [w, h] = size(p.cells)
    const { c, bx, by } = this.L
    const s = c * 1.05
    const cx = d.px
    const cy = d.py - d.lift - (d.lift ? (h * s) / 2 - s / 2 : 0)
    let gx = Math.round((cx - bx) / c - w / 2)
    let gy = Math.round((cy - by) / c - h / 2)
    if (gx < -1 || gy < -1 || gx > N - w + 1 || gy > N - h + 1) return null
    gx = Math.max(0, Math.min(N - w, gx))
    gy = Math.max(0, Math.min(N - h, gy))
    return canPlace(this.run.board, p.cells, gx, gy) ? [gx, gy] : null
  }

  // ---------- input ----------

  private local(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  private down = (e: PointerEvent): void => {
    if (this.drag || this.run.over) return
    const [x, y] = this.local(e)
    const slot = this.L.slots.findIndex((r) => x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 10 && y <= r.y + r.h + 10)
    const p = slot >= 0 ? this.run.tray[slot] : null
    if (!p) return
    e.preventDefault()
    this.canvas.setPointerCapture(e.pointerId)
    this.backs = this.backs.filter((b) => b.slot !== slot)
    // finger hides the piece on touch: float it 1.5 cells above; mouse holds it at the cursor
    const lift = e.pointerType === 'mouse' ? 0 : this.L.c * 1.5
    this.drag = { slot, px: x, py: y, lift, start: performance.now(), from: this.slotPos(slot, p, this.L.ts) }
    this.ev.pick()
    this.kick()
  }

  private moveP = (e: PointerEvent): void => {
    if (!this.drag) return
    const [x, y] = this.local(e)
    this.drag.px = x
    this.drag.py = y
    this.kick()
  }

  private up = (e: PointerEvent): void => {
    if (!this.drag) return
    const [x, y] = this.local(e)
    this.drag.px = x
    this.drag.py = y
    const now = performance.now()
    const at = this.target()
    const from = this.dragPos(now)
    const slot = this.drag.slot
    this.drag = null
    if (!at) {
      this.backs.push({ slot, from, start: now })
      this.ev.invalid()
      this.kick()
      return
    }
    const piece = this.run.tray[slot]!
    const r = placePiece(this.run, slot, at[0], at[1])
    if (!r.ok) return
    this.lastDropAt = now
    this.drops.push({ cells: piece.cells, ink: piece.ink, from, gx: at[0], gy: at[1], start: now })
    const n = r.lines ? lineCount(r.lines) : 0
    if (n) {
      const multi = n >= 2
      const start = dropEnd(this.drops[this.drops.length - 1], this.reduced) + (multi && !this.reduced ? T.hitstop : 0)
      this.clears.push({ start, cells: r.cleared!, rows: r.lines!.rows, cols: r.lines!.cols, ink: piece.ink, multi, reduced: this.reduced, flakes: null })
      if (multi && !this.reduced) this.shakeAt = start
      if (this.run.chain.level >= 3) this.gridInk = piece.ink
    }
    if (this.run.chain.level < 3) this.gridInk = 0
    if (r.dealt) this.trayIn.start = dropEnd(this.drops[this.drops.length - 1], this.reduced)
    this.ev.move(r)
    this.kick()
  }

  private cancel = (): void => {
    if (!this.drag) return
    this.backs.push({ slot: this.drag.slot, from: this.dragPos(performance.now()), start: performance.now() })
    this.drag = null
    this.kick()
  }

  // ---------- paint ----------

  private paint(now: number): void {
    const { g, L, theme: t } = this
    const inks = t.inks
    g.clearRect(0, 0, L.W, L.H)
    g.save()
    const sp = (now - this.shakeAt) / T.shake
    if (sp >= 0 && sp < 1) {
      const a = 3 * (1 - sp)
      g.translate(Math.sin(sp * 40) * a, Math.cos(sp * 33) * a * 0.6)
    }
    draw.board(g, t, L.bx, L.by, L.c, this.gridInk ? inks[this.gridInk - 1].alpha(0.55) : null)
    const hidden = new Set<number>()
    for (const d of this.drops) if (now < dropEnd(d, this.reduced)) for (const [cx, cy] of d.cells) hidden.add((d.gy + cy) * N + d.gx + cx)
    const b = this.run.board
    for (let i = 0; i < N * N; i++) if (b[i] && !hidden.has(i)) draw.tile(g, inks[b[i] - 1], L.bx + (i % N) * L.c, L.by + Math.floor(i / N) * L.c, L.c)

    const at = this.target()
    if (this.drag && at) {
      const p = this.run.tray[this.drag.slot]!
      const lines = wouldClear(b, p.cells, at[0], at[1])
      g.fillStyle = inks[p.ink - 1].alpha(t.dark ? 0.3 : 0.38)
      for (const r of lines.rows) g.fillRect(L.bx, L.by + r * L.c, 8 * L.c, L.c)
      for (const c of lines.cols) g.fillRect(L.bx + c * L.c, L.by, L.c, 8 * L.c)
      draw.ghost(g, t, p.cells, L.bx + at[0] * L.c, L.by + at[1] * L.c, L.c)
    }
    for (const c of this.clears) drawClear(g, L, inks, c, now, hidden)
    for (const d of this.drops) if (now < dropEnd(d, this.reduced)) drawDrop(g, L, inks, d, now, this.reduced)
    g.restore()

    // tray
    this.run.tray.forEach((p, slot) => {
      if (!p || this.drag?.slot === slot) return
      const rest = this.slotPos(slot, p, L.ts)
      const back = this.backs.find((k) => k.slot === slot)
      if (back) {
        const k = this.reduced ? 1 : easeInOut(clamp01((now - back.start) / T.back))
        draw.piece(g, inks[p.ink - 1], p.cells, lerp(back.from.x, rest.x, k), lerp(back.from.y, rest.y, k), lerp(back.from.s, rest.s, k))
        return
      }
      const k = this.reduced ? 1 : easeOut(clamp01((now - this.trayIn.start - slot * T.stagger) / T.trayIn))
      const dy = (1 - k) * L.c * 2
      draw.piece(g, inks[p.ink - 1], p.cells, rest.x, rest.y + dy, rest.s, this.reduced ? clamp01((now - this.trayIn.start) / 120) : k)
    })

    if (this.drag) {
      const p = this.run.tray[this.drag.slot]!
      const pos = this.dragPos(now)
      g.save()
      g.shadowColor = 'rgb(0 0 0 / 0.14)'
      g.shadowBlur = 24
      g.shadowOffsetY = 8
      draw.piecePath(g, p.cells, pos.x, pos.y, pos.s)
      g.fillStyle = t.surface
      g.fill()
      g.restore()
      draw.piece(g, inks[p.ink - 1], p.cells, pos.x, pos.y, pos.s)
    }
  }
}
