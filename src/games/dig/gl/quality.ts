// How much the picture may cost. One ladder, from everything to the cheapest: each step gives up the thing the eye misses
// least, and pixels go last and never below 85%. The governor walks it by watching real frame gaps.

export interface Detail {
  /** Outlines around flying chunks. */
  chunkLines: boolean
  /** Share of particles thrown. */
  particles: number
  /** Resolution of smoke and fire, as a share of the canvas. */
  soft: number
  /** Ripple and multisampling (only screens with big pixels need the latter). */
  extras: boolean
  /** Share of the full resolution (which is capped at 2 pixels per CSS px). */
  scale: number
}

export const LADDER: readonly Detail[] = [
  { chunkLines: true, particles: 1, soft: 0.5, extras: true, scale: 1 },
  { chunkLines: false, particles: 1, soft: 0.5, extras: true, scale: 1 },
  { chunkLines: false, particles: 0.7, soft: 0.5, extras: true, scale: 1 },
  { chunkLines: false, particles: 0.45, soft: 0.5, extras: true, scale: 1 },
  { chunkLines: false, particles: 0.45, soft: 0.35, extras: true, scale: 1 },
  { chunkLines: false, particles: 0.45, soft: 0.35, extras: false, scale: 1 },
  { chunkLines: false, particles: 0.45, soft: 0.35, extras: false, scale: 0.92 },
  { chunkLines: false, particles: 0.45, soft: 0.35, extras: false, scale: 0.85 },
]

/** Where a device starts, from the cost of one busy frame in the load-time bench (ms). */
export const startLevel = (ms: number): number => (ms < 7 ? 0 : ms < 12 ? 2 : ms < 20 ? 4 : 5)

export const FRAME = 1000 / 60

/** Holds the picture to 60 frames a second on faster screens, and learns how often the screen refreshes. */
export class Pace {
  /** Milliseconds between two refreshes of the screen. */
  refresh = FRAME
  private last = 0
  private due = 0
  private seen = Infinity
  private n = 0

  /** Called on every refresh: draw this one? */
  take(now: number): boolean {
    if (this.last && now > this.last) {
      this.seen = Math.min(this.seen, now - this.last)
      if (++this.n >= 30) {
        this.refresh = Math.min(FRAME, Math.max(4, this.seen))
        this.seen = Infinity
        this.n = 0
      }
    }
    this.last = now
    if (now < this.due - 2) return false
    this.due = Math.max(this.due + FRAME, now + FRAME / 2)
    return true
  }

  /** The loop slept: do not count the pause. */
  rest(): void {
    this.last = 0
    this.due = 0
  }

  /** The longest gap between frames that is still on time here (90 Hz can only alternate 11 and 22 ms). */
  get allowed(): number {
    return Math.ceil(FRAME / this.refresh - 0.1) * this.refresh + 3
  }
}

const WINDOW = 60

/** Steps down when frames come late, back up after a quiet spell. */
export class Governor {
  private gaps = new Float64Array(WINDOW)
  private sorted = new Float64Array(WINDOW)
  private n = 0
  private calm = 0
  private wait = 3000
  private climbed = false

  constructor(public level = 0) {}

  /** One frame took `gap` ms; `allowed` is on time. True when the level changed. */
  frame(gap: number, allowed: number): boolean {
    if (gap > 250) return false // another tab, a system dialog
    this.gaps[this.n++] = gap
    if (this.n < WINDOW) return false
    this.n = 0
    this.sorted.set(this.gaps)
    this.sorted.sort()
    const p95 = this.sorted[Math.floor(WINDOW * 0.95)]
    if (p95 > allowed) {
      this.calm = 0
      // the step up did not hold: be slower to try again
      if (this.climbed) this.wait = Math.min(60_000, this.wait * 2)
      this.climbed = false
      if (this.level >= LADDER.length - 1) return false
      this.level++
      return true
    }
    let sum = 0
    for (const g of this.gaps) sum += g
    this.calm += sum
    if (this.calm < this.wait || !this.level) return false
    this.calm = 0
    this.climbed = true
    this.level--
    return true
  }
}
