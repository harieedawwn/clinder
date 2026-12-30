// Motion helpers for the v3 look (docs/spec/v3-look.md §2): surfaces open from where the finger was and return there.
export const reduced = (): boolean =>
  document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches

const linearOk = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)')
/** Critically damped: large surfaces settle without a bounce. */
export const SETTLE = linearOk
  ? 'linear(0, .036 3%, .127 7%, .3 13%, .5 21%, .68 30%, .81 39%, .9 49%, .955 60%, .985 74%, 1)'
  : 'cubic-bezier(.22, 1, .36, 1)'
export const OPEN_MS = 460
export const CLOSE_MS = 340

export interface Shift { x: number; y: number }

/** The clip and shift that make `el` look exactly like `from`. `el` is only moved as far as needed to cover `from`. */
export function cover(el: HTMLElement, from: DOMRect, radius: string): { frame: Keyframe; shift: Shift } {
  const to = el.getBoundingClientRect()
  const axis = (a0: number, a1: number, b0: number, b1: number) => (a0 < b0 ? a0 - b0 : a1 > b1 ? Math.min(a1 - b1, a0 - b0) : 0)
  const x = axis(from.left, from.right, to.left, to.right)
  const y = axis(from.top, from.bottom, to.top, to.bottom)
  const px = (v: number) => `${Math.max(0, v).toFixed(1)}px`
  const inset = [from.top - to.top - y, to.right + x - from.right, to.bottom + y - from.bottom, from.left - to.left - x].map(px).join(' ')
  return { frame: { transform: `translate(${x}px, ${y}px)`, clipPath: `inset(${inset} round ${radius})` }, shift: { x, y } }
}

/** Shared parts ([data-fly="name"] in both surfaces) travel from their old spot to the new one. */
export function fly(el: HTMLElement, source: HTMLElement, shift: Shift): Keyframe {
  const a = source.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  const size = (e: HTMLElement) => (e.dataset.fly === 'icon' ? e.getBoundingClientRect().height : parseFloat(getComputedStyle(e).fontSize))
  const k = size(source) / size(el)
  return { transformOrigin: '0 0', transform: `translate(${a.left - b.left - shift.x}px, ${a.top - b.top - shift.y}px) scale(${k})` }
}

/** Resolves true when the animations ran to the end, false when they were cancelled or replaced. */
export async function done(anims: Animation[]): Promise<boolean> {
  return Promise.all(anims.map((a) => a.finished)).then(() => true, () => false)
}

/** The same keyframes played backwards, with their offsets mirrored. */
export const backwards = (frames: Keyframe[]): Keyframe[] =>
  [...frames].reverse().map((f) => (typeof f.offset === 'number' ? { ...f, offset: 1 - f.offset } : f))
