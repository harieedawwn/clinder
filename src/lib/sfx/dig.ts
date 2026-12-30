// Interface cues of Xếp khối, built from the app's own primitives (src/lib/sound.ts): resin tiles on packed earth,
// steel casings, ink. Warm and short; blasts are recordings (blasts.ts).
import { audio, body, sweep, thock, tick } from '../sound'

export type DigCue = 'pick' | 'place' | 'nope' | 'clear' | 'charge' | 'full' | 'coin' | 'arm' | 'fuse' | 'drill' | 'suck' | 'pop' | 'chest' | 'relic' | 'sand' | 'splash' | 'fossil'

const GAP: Partial<Record<DigCue, number>> = { coin: 45, pop: 35, pick: 40, place: 40, nope: 120, sand: 90, splash: 120 }
const last = new Map<DigCue, number>()

const RECIPES: Record<DigCue, (t: number, n: number) => void> = {
  pick: (t) => { tick(t, { freq: 2400, gain: 0.16, dur: 0.004 }); body(t, { freq: 210, decay: 0.03, gain: 0.16, tone: 1200 }) },
  // tile edge on earth, then the weight settling
  place: (t) => { thock(t, 148, 0.06, 0.62, 2500, 1100); tick(t + 0.018, { freq: 520, q: 0.6, dur: 0.03, gain: 0.2 }) },
  nope: (t) => { tick(t, { freq: 800, gain: 0.18, dur: 0.005 }); body(t, { freq: 104, drop: 1.25, decay: 0.07, gain: 0.45, tone: 480 }) },
  // one ink stroke; the tiles that sink after it play 'pop'
  clear: (t, n) => { const r = 2 ** (Math.min(n, 6) / 6); sweep(t, 900 * r, 2600 * r, 0.15, 0.2); body(t + 0.05, { freq: 98, decay: 0.12, gain: 0.4, tone: 700 }) },
  pop: (t, n) => thock(t, 230 + Math.min(n, 12) * 14, 0.028, 0.2, 2900, 1700),
  // the bar clicks one notch up: a latch, not a chime
  charge: (t, n) => { thock(t, 196 + n * 26, 0.075, 0.5, 3000, 1700); body(t + 0.055, { freq: 294 + n * 39, decay: 0.1, gain: 0.26, tone: 1500 }) },
  full: (t) => { thock(t, 220, 0.08, 0.55, 3000, 1800); body(t + 0.07, { freq: 330, decay: 0.2, gain: 0.34, tone: 1700 }); body(t + 0.07, { freq: 110, decay: 0.22, gain: 0.34, tone: 600 }) },
  coin: (t) => { tick(t, { freq: 5200, q: 3, dur: 0.012, gain: 0.26 }); tick(t + 0.028, { freq: 6100, q: 3, dur: 0.018, gain: 0.2 }); body(t, { freq: 390, decay: 0.03, gain: 0.12, tone: 2200 }) },
  // a heavy casing set down, then the ring of its cap
  arm: (t) => { thock(t, 88, 0.13, 0.7, 1700, 800); tick(t + 0.05, { freq: 2100, q: 2, dur: 0.012, gain: 0.3 }) },
  fuse: (t) => { sweep(t, 3200, 5200, 0.22, 0.16); for (let i = 0; i < 6; i++) tick(t + 0.02 + i * 0.034 * (0.7 + Math.random() * 0.6), { freq: 4400, q: 1.1, dur: 0.006, gain: 0.28 }) },
  // teeth biting rock, faster and faster, over a rumble
  drill: (t) => { sweep(t, 90, 260, 0.55, 0.5); for (let i = 0; i < 15; i++) { const at = t + 0.55 * (i / 15) ** 0.8; tick(at, { freq: 900 + i * 60, q: 0.7, dur: 0.018, gain: 0.32 }); body(at, { freq: 92 + i * 3, decay: 0.035, gain: 0.22, tone: 500 }) } },
  // air drawn in: wide noise climbing, cut dead at the end
  suck: (t) => { sweep(t, 120, 900, 0.95, 0.7); sweep(t + 0.35, 300, 2400, 0.6, 0.35); body(t, { freq: 58, drop: 0.8, decay: 0.95, gain: 0.5, tone: 260 }) },
  // latch, then the lid thumping back and the coins inside shifting
  chest: (t) => { thock(t, 196, 0.05, 0.45, 2800, 1500); thock(t + 0.09, 112, 0.11, 0.6, 1800, 800); for (let i = 0; i < 3; i++) tick(t + 0.13 + i * 0.034, { freq: 4700 + i * 500, q: 3, dur: 0.014, gain: 0.18 }) },
  // a heavy thing set on the counter, with a short two-note lift
  relic: (t) => { thock(t, 130, 0.09, 0.55, 2200, 900); body(t + 0.05, { freq: 392, decay: 0.16, gain: 0.3, tone: 1600 }); body(t + 0.16, { freq: 587, decay: 0.24, gain: 0.26, tone: 1900 }) },
  // grains sliding
  sand: (t) => { sweep(t, 2600, 700, 0.3, 0.22); for (let i = 0; i < 7; i++) tick(t + i * 0.033, { freq: 1500 + Math.random() * 1400, q: 0.8, dur: 0.012, gain: 0.14 }) },
  splash: (t) => { sweep(t, 500, 2200, 0.18, 0.35); for (let i = 0; i < 4; i++) body(t + 0.03 + i * 0.05, { freq: 320 + i * 70, drop: 0.7, decay: 0.05, gain: 0.22, tone: 1400 }) },
  // stone on stone, brushed clean
  fossil: (t) => { thock(t, 260, 0.04, 0.4, 3200, 1800); sweep(t + 0.05, 1800, 3400, 0.14, 0.12); thock(t + 0.21, 190, 0.07, 0.4, 2400, 1200) },
}

/** `n`: charge number, combo length or the index of a tile, which lifts the pitch a little. */
export function cue(name: DigCue, n = 0): void {
  const ctx = audio()
  if (!ctx) return
  const now = performance.now()
  if (now - (last.get(name) ?? -Infinity) < (GAP[name] ?? 0)) return
  last.set(name, now)
  RECIPES[name](ctx.currentTime + 0.004, n)
}
