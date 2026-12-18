// Fits board + tray into the canvas: tray under the board in portrait, beside it in landscape.
export interface Rect { x: number; y: number; w: number; h: number }

export interface Layout {
  W: number
  H: number
  /** Board origin and cell size. */
  bx: number
  by: number
  c: number
  /** Tray slots; with the Giữ chỗ upgrade the last one is the hold slot. */
  slots: Rect[]
  /** Cell size of pieces resting in the tray. */
  ts: number
  wide: boolean
}

export function layout(W: number, H: number, n = 3, hold = false): Layout {
  const k = n + (hold ? 1 : 0)
  const pad = Math.max(8, Math.min(W, H) * 0.03)
  const wide = W > H * 1.15
  let B: number
  if (wide) B = Math.min(H - 2 * pad, (W - 3 * pad) / 1.42)
  else B = Math.min(W - 2 * pad, (H - 3 * pad) / 1.4, 560)
  B = Math.max(160, Math.floor(B / 8) * 8)
  const c = B / 8
  const slots: Rect[] = []
  let bx: number
  let by: number
  if (wide) {
    const tw = B * 0.4
    bx = Math.round((W - B - tw - pad) / 2)
    by = Math.round((H - B) / 2)
    for (let i = 0; i < k; i++) slots.push({ x: bx + B + pad, y: by + (i * B) / k, w: tw, h: B / k })
  } else {
    const th = B * 0.38
    bx = Math.round((W - B) / 2)
    by = Math.round(Math.max(pad, (H - B - th - pad) / 2))
    for (let i = 0; i < k; i++) slots.push({ x: bx + (i * B) / k, y: by + B + pad, w: B / k, h: th })
  }
  const ts = Math.min(c * 0.5, ...slots.map((s) => Math.min(s.w, s.h) / 5.6))
  return { W, H, bx, by, c, slots, ts, wide }
}
