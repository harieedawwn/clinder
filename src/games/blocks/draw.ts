// Canvas drawing primitives: graph-paper board, flat printed tiles, dashed ghost.
import type { Cell } from '../../core/blocks/pieces'
import { inkAlpha, type Ink, type Theme } from './palette'

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

/** One flat paper tile: ink fill, thin lighter top edge, thin darker bottom edge. */
export function tile(g: CanvasRenderingContext2D, ink: Ink, x: number, y: number, s: number, alpha = 1): void {
  const inset = Math.max(1, s * 0.04)
  const r = Math.max(2, s * 0.09)
  const e = s > 24 ? 2 : 1
  const w = s - inset * 2
  if (w <= 0) return
  g.globalAlpha = alpha
  g.save()
  roundRect(g, x + inset, y + inset, w, w, r)
  g.clip()
  g.fillStyle = ink.fill
  g.fillRect(x, y, s, s)
  g.fillStyle = ink.top
  g.fillRect(x, y + inset, s, e)
  g.fillStyle = ink.bottom
  g.fillRect(x, y + inset + w - e, s, e)
  g.restore()
  g.globalAlpha = 1
}

export function piece(g: CanvasRenderingContext2D, ink: Ink, cells: Cell[], x: number, y: number, s: number, alpha = 1): void {
  for (const [cx, cy] of cells) tile(g, ink, x + cx * s, y + cy * s, s, alpha)
}

/** Union of the piece's cells as one path (for a single neutral shadow). */
export function piecePath(g: CanvasRenderingContext2D, cells: Cell[], x: number, y: number, s: number): void {
  g.beginPath()
  const inset = Math.max(1, s * 0.04)
  for (const [cx, cy] of cells) g.roundRect(x + cx * s + inset, y + cy * s + inset, s - inset * 2, s - inset * 2, Math.max(2, s * 0.09))
}

export function board(g: CanvasRenderingContext2D, t: Theme, bx: number, by: number, c: number, gridTint: string | null): void {
  const B = c * 8
  roundRect(g, bx - 0.5, by - 0.5, B + 1, B + 1, 14)
  g.fillStyle = t.surface
  g.fill()
  g.lineWidth = 1
  g.strokeStyle = t.line
  g.stroke()
  g.save()
  roundRect(g, bx, by, B, B, 14)
  g.clip()
  // graph paper: faint half-cell lines, stronger cell lines
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const o = Math.round(i * c + c / 2) + 0.5
    g.moveTo(bx + o, by)
    g.lineTo(bx + o, by + B)
    g.moveTo(bx, by + o)
    g.lineTo(bx + B, by + o)
  }
  g.strokeStyle = inkAlpha(t, t.dark ? 0.035 : 0.04)
  g.stroke()
  g.beginPath()
  for (let i = 1; i < 8; i++) {
    const o = Math.round(i * c) + 0.5
    g.moveTo(bx + o, by)
    g.lineTo(bx + o, by + B)
    g.moveTo(bx, by + o)
    g.lineTo(bx + B, by + o)
  }
  g.strokeStyle = gridTint ?? inkAlpha(t, t.dark ? 0.09 : 0.1)
  g.lineWidth = gridTint ? 1.5 : 1
  g.stroke()
  g.restore()
}

/** Dashed outline around the outer edges of a piece at a board position. */
export function ghost(g: CanvasRenderingContext2D, t: Theme, cells: Cell[], x: number, y: number, c: number): void {
  const has = new Set(cells.map(([a, b]) => `${a},${b}`))
  const i = 2.5
  g.beginPath()
  for (const [cx, cy] of cells) {
    const L = x + cx * c
    const T = y + cy * c
    if (!has.has(`${cx},${cy - 1}`)) { g.moveTo(L, T + i); g.lineTo(L + c, T + i) }
    if (!has.has(`${cx},${cy + 1}`)) { g.moveTo(L, T + c - i); g.lineTo(L + c, T + c - i) }
    if (!has.has(`${cx - 1},${cy}`)) { g.moveTo(L + i, T); g.lineTo(L + i, T + c) }
    if (!has.has(`${cx + 1},${cy}`)) { g.moveTo(L + c - i, T); g.lineTo(L + c - i, T + c) }
  }
  g.setLineDash([Math.max(3, c * 0.12), Math.max(3, c * 0.1)])
  g.lineWidth = 1.5
  g.strokeStyle = inkAlpha(t, t.dark ? 0.55 : 0.45)
  g.stroke()
  g.setLineDash([])
}
