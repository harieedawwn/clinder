// The three waiting pieces, drawn in the canvas under the world with the same tiles and light.
import * as THREE from 'three'
import type { TrayPiece } from '../../core/dig/dealer'
import { SHAPE_BY_ID } from '../../core/dig/pieces'
import type { Stage } from './gl/stage'

export const boxOf = (id: string) => {
  const cells = SHAPE_BY_ID.get(id)!.cells
  return { cells, w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 }
}

const V = new THREE.Vector3()

export class Tray {
  pieces: (TrayPiece | null)[] = []
  /** Slot under the finger: not drawn here. */
  hidden = -1
  /** Pieces that fit nowhere are shown pale. */
  dim: boolean[] = []
  private born: number[] = []
  private zone = { x: 0, y: 0, w: 1, h: 1 }
  /** Slots stacked (phones held sideways). */
  private column = false
  private dirty = true

  constructor(private stage: Stage) {}

  layout(x: number, y: number, w: number, h: number, column: boolean): void {
    this.column = column
    this.zone = { x, y, w, h }
    this.dirty = true
  }

  deal(pieces: (TrayPiece | null)[], animate: boolean): void {
    this.pieces = [...pieces]
    this.born = pieces.map((_, k) => (animate ? -k * 0.06 : 1))
    this.dirty = true
  }

  /** The piece came back from a drag. */
  bounce(slot: number): void {
    this.born[slot] = 0.08
    this.dirty = true
  }

  touch(): void {
    this.dirty = true
  }

  centre(slot: number): { x: number; y: number } {
    const z = this.zone
    const k = (slot + 0.5) / this.pieces.length
    return this.column ? { x: z.x + z.w / 2, y: z.y + z.h * k } : { x: z.x + z.w * k, y: z.y + z.h / 2 }
  }

  /** Slot under a canvas point; the whole third is grabbable. */
  slotAt(px: number, py: number): number {
    const z = this.zone
    if (py < z.y - 6 || px < z.x || px >= z.x + z.w) return -1
    const k = Math.floor((this.column ? (py - z.y) / z.h : (px - z.x) / z.w) * this.pieces.length)
    return this.pieces[k] ? k : -1
  }

  size(slot: number): number {
    const p = this.pieces[slot]
    if (!p) return 1
    const b = boxOf(p.id)
    const z = this.zone
    const n = this.pieces.length
    return Math.min(30, (z.w / (this.column ? 1 : n) - 18) / b.w, (z.h / (this.column ? n : 1) - 22) / (b.h * 0.86))
  }

  step(dt: number): boolean {
    let moving = false
    for (let k = 0; k < this.born.length; k++)
      if (this.born[k] < 0.3) {
        this.born[k] += dt
        moving = true
      }
    if (!moving && !this.dirty) return false
    this.dirty = false
    const m = this.stage.tray
    m.begin()
    this.pieces.forEach((p, k) => {
      if (!p || k === this.hidden || this.born[k] <= 0) return
      const t = Math.min(1, this.born[k] / 0.3)
      const s = this.size(k) * (1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2)
      const b = boxOf(p.id)
      const c = this.centre(k)
      this.stage.trayPoint(c.x, c.y, V)
      const ink = this.stage.inks[p.ink - 1]
      const g = (ink[0] + ink[1] + ink[2]) / 3
      const col = this.dim[k] ? ink.map((v) => v * 0.28 + g * 0.5) : ink
      for (const [x, y] of b.cells) m.add(V.x + (x + 0.5 - b.w / 2) * s, V.y, V.z + (y + 0.5 - b.h / 2) * s, s, col)
    })
    m.end()
    return moving
  }
}
