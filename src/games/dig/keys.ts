// Keyboard shortcuts of the pit (desktop).
import type { Game } from './game'

export function digKey(e: KeyboardEvent, game: Game | null, carrying: number, open: { ask: () => void; shop: () => void; book: () => void }): void {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const dirs: Record<string, 0 | 1 | 2 | 3> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }
  if (e.key in dirs && carrying >= 0) game?.turn(dirs[e.key])
  else if (e.key === 'Escape') game?.cancelDrag()
  else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) game?.explode()
  else if (e.code === 'KeyQ') open.ask()
  else if (e.code === 'KeyX') open.shop()
  else if (e.code === 'KeyB') open.book()
  else return
  e.preventDefault()
}
