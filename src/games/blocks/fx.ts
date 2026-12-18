// Short-lived canvas effects: drop snap, line-clear sweep, tiles breaking into flakes.
import { N } from '../../core/blocks/board'
import type { Cell } from '../../core/blocks/pieces'
import { tile } from './draw'
import type { Layout } from './layout'
import { clamp01, easeInOut, easeOut, lerp, spring } from './motion'
import type { Ink } from './palette'

export const T = { pick: 120, drop: 150, back: 220, hitstop: 40, sweep: 140, flakes: 450, trayIn: 220, stagger: 40, shake: 180 }

export interface Drop { cells: Cell[]; ink: number; from: { x: number; y: number; s: number }; gx: number; gy: number; start: number }

interface Flake { x: number; y: number; w: number; h: number; vx: number; vy: number; vr: number; ink: number }

export interface Clear {
  start: number
  cells: { i: number; ink: number }[]
  rows: number[]
  cols: number[]
  ink: number
  multi: boolean
  reduced: boolean
  flakes: Flake[] | null
}

export const dropEnd = (d: Drop, reduced: boolean) => d.start + (reduced ? 0 : T.drop)
export const clearEnd = (c: Clear) => c.start + (c.reduced ? 160 : T.sweep + T.flakes)

export function drawDrop(g: CanvasRenderingContext2D, L: Layout, inks: Ink[], d: Drop, now: number, reduced: boolean): void {
  const p = reduced ? 1 : clamp01((now - d.start) / T.drop)
  const e = spring(p)
  const x = lerp(d.from.x, L.bx + d.gx * L.c, e)
  const y = lerp(d.from.y, L.by + d.gy * L.c, e)
  const s = lerp(d.from.s, L.c, e)
  for (const [cx, cy] of d.cells) tile(g, inks[d.ink - 1], x + cx * s, y + cy * s, s)
}

function makeFlakes(L: Layout, c: Clear): Flake[] {
  const out: Flake[] = []
  const s = L.c
  for (const { i, ink } of c.cells) {
    const x = L.bx + (i % N) * s
    const y = L.by + Math.floor(i / N) * s
    const k = 2 + Math.floor(Math.random() * 3)
    const vertical = Math.random() < 0.5
    for (let j = 0; j < k; j++) {
      const w = vertical ? s / k : s
      const h = vertical ? s : s / k
      const fx = vertical ? x + j * w : x
      const fy = vertical ? y : y + j * h
      out.push({ x: fx, y: fy, w, h, vx: (Math.random() - 0.5) * s * 3, vy: -s * (1 + Math.random() * 2.2), vr: (Math.random() - 0.5) * 8, ink })
    }
  }
  return out
}

/** Sweep in the moment's ink, then the tiles break into flakes that fall and fade. */
export function drawClear(g: CanvasRenderingContext2D, L: Layout, inks: Ink[], c: Clear, now: number, hidden: Set<number>): void {
  const t = now - c.start
  const s = L.c
  const sweepInk = inks[c.ink - 1]
  if (t < 0) {
    for (const { i, ink } of c.cells) if (!hidden.has(i)) tile(g, inks[ink - 1], L.bx + (i % N) * s, L.by + Math.floor(i / N) * s, s)
    return
  }
  if (c.reduced) {
    const a = 1 - clamp01(t / 160)
    for (const { i, ink } of c.cells) tile(g, inks[ink - 1], L.bx + (i % N) * s, L.by + Math.floor(i / N) * s, s, a)
    g.fillStyle = sweepInk.alpha(0.45 * a)
    for (const r of c.rows) g.fillRect(L.bx, L.by + r * s, 8 * s, s)
    for (const col of c.cols) g.fillRect(L.bx + col * s, L.by, s, 8 * s)
    return
  }
  if (t < T.sweep) {
    const p = easeOut(t / T.sweep)
    for (const { i, ink } of c.cells) tile(g, inks[ink - 1], L.bx + (i % N) * s, L.by + Math.floor(i / N) * s, s)
    g.fillStyle = sweepInk.alpha(c.multi ? 0.85 : 0.7)
    const len = 8 * s * p
    const sk = s * 0.25
    for (const r of c.rows) {
      const y = L.by + r * s + 2
      g.beginPath()
      g.moveTo(L.bx, y)
      g.lineTo(L.bx + len, y)
      g.lineTo(L.bx + len - sk, y + s - 4)
      g.lineTo(L.bx, y + s - 4)
      g.fill()
    }
    for (const col of c.cols) {
      const x = L.bx + col * s + 2
      g.beginPath()
      g.moveTo(x, L.by)
      g.lineTo(x + s - 4, L.by)
      g.lineTo(x + s - 4, L.by + len - sk)
      g.lineTo(x, L.by + len)
      g.fill()
    }
    if (c.multi && t < 70) {
      // flash the cross-section where lines meet
      g.fillStyle = sweepInk.alpha(1 - t / 70)
      for (const r of c.rows) for (const col of c.cols) g.fillRect(L.bx + col * s, L.by + r * s, s, s)
    }
    return
  }
  if (!c.flakes) c.flakes = makeFlakes(L, c)
  const ft = (t - T.sweep) / 1000
  const p = clamp01((t - T.sweep) / T.flakes)
  const gravity = s * 30
  const alpha = 1 - easeInOut(clamp01((p - 0.25) / 0.75))
  const shrink = 1 - 0.45 * p
  for (const f of c.flakes) {
    const x = f.x + f.vx * ft
    const y = f.y + f.vy * ft + 0.5 * gravity * ft * ft
    g.save()
    g.globalAlpha = alpha
    g.translate(x + f.w / 2, y + f.h / 2)
    g.rotate(f.vr * ft)
    g.scale(shrink, shrink)
    g.fillStyle = inks[f.ink - 1].fill
    g.fillRect(-f.w / 2 + 0.5, -f.h / 2 + 0.5, f.w - 1, f.h - 1)
    g.restore()
  }
}
