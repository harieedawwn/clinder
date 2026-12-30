// Hash router (docs/ARCH.md "Routing"). Never reads location.search.
import { tick } from 'svelte'
import { transition } from '../lib/vt'
import { library_ui } from './session.svelte'

export type Route =
  | { name: 'home' }
  | { name: 'new' }
  | { name: 'edit'; id: string }
  | { name: 'play'; id: string }
  | { name: 'result'; id: string }
  | { name: 'review'; id: string }
  | { name: 'key'; id: string; paper?: boolean }
  | { name: 'read'; id: string; section?: number }
  /** Removed Thử thách links: resolved to the library with the set open. */
  | { name: 'gone'; id: string }
  | { name: 'blocks'; id: string }
  | { name: 'guide' }
  | { name: 'shared'; payload: string }
  | { name: 'lab-blocks' }
  | { name: 'lab-dig' }

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '')
  if (h.startsWith('s=') || h.startsWith('k=')) return { name: 'shared', payload: h.slice(2) }
  const [, a = '', b = '', c = ''] = h.split('/')
  const id = decodeURIComponent(b)
  if (a === 'new') return { name: 'new' }
  if (a === 'guide') return { name: 'guide' }
  if (a === 'lab' && b === 'blocks') return { name: 'lab-blocks' }
  if (a === 'lab' && b === 'dig') return { name: 'lab-dig' }
  if (a === 'key' && id) return { name: 'key', id, paper: c === 'de' }
  if (a === 'read' && id) return { name: 'read', id, section: /^\d+$/.test(c) ? Number(c) : undefined }
  if ((a === 'edit' || a === 'play' || a === 'result' || a === 'review' || a === 'blocks') && id) return { name: a, id }
  if (a === 'challenge' && id) return { name: 'gone', id }
  return { name: 'home' }
}

/** Old links to a removed screen become the library; `open` then shows that set's sheet. */
function resolve(route: Route): { route: Route; open?: string } {
  if (route.name !== 'gone') return { route }
  history.replaceState(history.state, '', '#/')
  return { route: { name: 'home' }, open: route.id }
}

const first = resolve(parseHash(location.hash))
if (first.open) library_ui.openId = first.open
export const router = $state({ route: first.route })

export const viewTransitions = 'startViewTransition' in document

/** Set by a view with unsaved work: return true to block leaving (hash is restored; the view decides what to do). */
export const leaveGuard = { check: null as ((target: string) => boolean) | null }
let accepted = location.hash

window.addEventListener('hashchange', () => {
  if (location.hash === accepted) return
  if (leaveGuard.check?.(location.hash)) {
    location.hash = accepted
    return
  }
  const next = resolve(parseHash(location.hash))
  accepted = location.hash
  void transition(async () => {
    router.route = next.route
    await tick()
    // Only now is the new library view mounted: the old one must not consume it.
    if (next.open) library_ui.openId = next.open
  })
})

export function go(path: string): void {
  const target = '#' + path
  if (location.hash !== target) location.hash = target
}
