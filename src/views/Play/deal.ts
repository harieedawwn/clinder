// Card-stack transitions (docs/DESIGN.md motion #4). Transform + opacity only; reduced motion → short crossfade.
// Forward: the top card flies off to the left and the card under it rises. Back: the previous card returns from the left.
import type { TransitionConfig } from 'svelte/transition'

const SPRING: [number, number][] = [[0, 0], [0.07, 0.5], [0.15, 0.86], [0.24, 1.02], [0.3, 1.04], [0.41, 1.01], [1, 1]]

/** JS twin of the CSS --spring linear() curve. */
export function spring(t: number): number {
  for (let i = 1; i < SPRING.length; i++) {
    const [x1, y1] = SPRING[i]
    if (t <= x1) {
      const [x0, y0] = SPRING[i - 1]
      return y0 + ((t - x0) / (x1 - x0)) * (y1 - y0)
    }
  }
  return 1
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const reduced = () => document.documentElement.dataset.motion === 'reduce'
const fade: TransitionConfig = { duration: 140, css: (t) => `opacity:${t}` }

/** Where the card directly under the top one sits (keep equal to `.deck::before`). */
const under = (k: number) => `translate3d(0,${-9 * k}px,0) scale(${1 - 0.035 * k}) rotate(${0.8 * k}deg)`
/** A card off the edge (`side` -1 left, 1 right): `k` 0 = on the pile, 1 = gone. `from` = where the finger left it (px). */
const aside = (k: number, from = 0, side = -1) => `translate3d(calc(${from * (1 - k)}px + ${115 * k * side}%),0,0) rotate(${from * (1 - k) * 0.03 + 8 * k * side}deg)`

/** Leaving card: flies off (forward) or sinks into the stack under the returning one (back). */
export function leave(node: Element, { dir, side }: { dir: number; side: number }): TransitionConfig {
  if (reduced()) return fade
  const from = Number((node as HTMLElement).dataset.dx) || 0
  if (dir > 0) return { duration: 340, easing: easeOut, css: (t, u) => `z-index:2;transform:${aside(u, from, side)};opacity:${Math.min(1, t * 3)}` }
  return { duration: 320, easing: easeOut, css: (t, u) => `z-index:1;transform:translate3d(${from * t}px,0,0) ${under(u)};opacity:${1 - u * u}` }
}

/** Arriving card: rises from the stack (forward) or comes back from the side (back). */
export function deal(_: Element, { dir }: { dir: number }): TransitionConfig {
  if (reduced()) return fade
  if (dir > 0) return { duration: 360, easing: spring, css: (_t, u) => `z-index:1;transform:${under(u)}` }
  return { duration: 380, easing: spring, css: (t, u) => `z-index:3;transform:${aside(u)};opacity:${Math.min(1, t * 3)}` }
}
