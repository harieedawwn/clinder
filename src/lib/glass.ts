// Glass tiers (docs/spec/v3-look.md "Glass"): solid → blur → lens (Chromium desktop: the rim bends what is behind it). slop-ok: user asked
import { reduced } from './motion'

type Tier = 'solid' | 'blur' | 'lens' // slop-ok: user asked for glass on floating layers
interface Brands { userAgentData?: { brands: { brand: string }[] } }

function best(): Tier {
  if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return 'solid'
  if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) return 'solid' // slop-ok: user asked
  const chromium = (navigator as Navigator & Brands).userAgentData?.brands.some((b) => b.brand === 'Chromium')
  return chromium && matchMedia('(hover: hover) and (pointer: fine)').matches ? 'lens' : 'blur'
}

let tier: Tier = 'solid'
function use(t: Tier) {
  tier = t
  document.documentElement.dataset.glass = t
}

export function startGlass(): () => void {
  const query = matchMedia('(prefers-reduced-transparency: reduce)')
  const set = () => use(best())
  set()
  query.addEventListener('change', set)
  return () => query.removeEventListener('change', set)
}

let still = 0
/** Something moves for about `ms`: phones show the solid tint until it stops. Call again to extend. */
export function moving(ms = 160): void {
  const root = document.documentElement
  root.dataset.moving = ''
  clearTimeout(still)
  still = window.setTimeout(() => delete root.dataset.moving, ms)
}

let probed = false
/** Watches the first glass surface open; a slow device drops one tier at a time, down to solid. */
export function probe(): void {
  if (probed || tier === 'solid' || reduced()) return
  probed = true
  const frames: number[] = []
  let last = 0
  const tick = (t: number) => {
    if (last) frames.push(t - last)
    last = t
    if (frames.length < 16) return void requestAnimationFrame(tick)
    const median = frames.sort((a, b) => a - b)[8]
    if (median <= 20) return
    use(tier === 'lens' ? 'blur' : 'solid')
    probed = false // look again next time: the lower tier may be slow too
  }
  requestAnimationFrame(tick)
}

/** Action: refraction at the rim, fetched only where the `lens` tier can run (Chromium with a mouse). */
export function lens(node: HTMLElement, radius: number) {
  if (best() !== 'lens') return
  let stop: (() => void) | undefined
  let gone = false
  void import('./lens').then((m) => {
    if (!gone) stop = m.refract(node, radius)
  })
  return { destroy() { gone = true; stop?.() } }
}
