// Signature transitions that no CSS rule can express (docs/DESIGN.md "Motion").
const reduced = (): boolean =>
  document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
export { reduced }

/** A mode tile grows into the screen it opens: a paper the shape of the tile spreads to the edges, then clears. */
export function bloom(from: HTMLElement | null | undefined): void {
  if (!from || reduced()) return
  const r = from.getBoundingClientRect()
  if (!r.width) return
  const paper = document.createElement('div')
  paper.setAttribute('aria-hidden', 'true')
  paper.style.cssText = 'position:fixed;inset:0;z-index:1000;pointer-events:none;background:var(--accent-soft)'
  document.body.append(paper)
  const inset = `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 18px)`
  const anim = paper.animate(
    [
      { clipPath: inset, opacity: 1 },
      { clipPath: 'inset(0 0 0 0 round 0px)', opacity: 1, offset: 0.6 },
      { clipPath: 'inset(0 0 0 0 round 0px)', opacity: 0 },
    ],
    { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' },
  )
  anim.onfinish = anim.oncancel = () => paper.remove()
}
