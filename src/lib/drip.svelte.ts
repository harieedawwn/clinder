// Long lists arrive a few rows per frame, so opening a screen never freezes a phone. Everything is there before a print.
import { flushSync } from 'svelte'

/** `count` rows may be drawn now: `first` at once, then `step` more each frame up to `total()`. Call while a component starts. */
export function drip(total: () => number, first: number, step: number): { readonly count: number; all: () => void } {
  let count = $state(first)
  $effect(() => {
    if (count >= total()) return
    const next = setTimeout(() => (count += step), 24)
    return () => clearTimeout(next)
  })
  $effect(() => {
    const now = () => flushSync(() => (count = Infinity))
    addEventListener('beforeprint', now)
    return () => removeEventListener('beforeprint', now)
  })
  return { get count() { return count }, all: () => (count = Infinity) }
}
