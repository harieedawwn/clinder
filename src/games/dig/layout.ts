// Where the canvas leaves room for the HTML controls: a column on phones, a docked rail on the right on desktop.
import type { Game } from './game'

/** Width of the desktop rail, CSS px (the HUD reads it as --dock). */
export const DOCK = 340

interface Parts {
  field: HTMLElement
  head: HTMLElement
  foot: HTMLElement
  purse: HTMLElement
}

/** `crater`: height of the panel under the orbiting crater view, or null while playing. */
export function place(game: Game, { field, head, foot, purse }: Parts, crater: number | null): void {
  const f = field.getBoundingClientRect()
  const wide = matchMedia('(min-width: 900px)').matches
  const h = head.getBoundingClientRect()
  const b = foot.getBoundingClientRect()
  const trayH = wide ? 180 : Math.max(92, Math.min(124, f.height * 0.16))
  const x = wide ? f.width - DOCK : 0
  const tray = { x, y: f.height - trayH, w: wide ? DOCK : f.width, h: trayH }
  const band = wide ? { x, y: 0, w: DOCK, h: f.height } : { x: 0, y: b.top - f.top, w: f.width, h: f.bottom - b.top + 1 }
  const size = { w: f.width, h: f.height, left: 0 }
  if (crater !== null) game.layout({ x: 0, y: 0, w: 0, h: 0 }, { ...size, top: 10, bottom: crater, right: 0 }, tray)
  else game.layout(band, { ...size, top: wide ? 0 : h.bottom - f.top, bottom: wide ? 0 : f.bottom - b.top, right: wide ? DOCK : 0 }, tray)
  const p = purse.getBoundingClientRect()
  game.stage.purse = { x: p.left - f.left + 10, y: p.top - f.top + p.height / 2 }
}
