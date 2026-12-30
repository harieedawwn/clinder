// Game time: callbacks in order, hit-stop and slow motion.

export class Clock {
  now = 0
  private queue: { t: number; fn: () => void }[] = []
  private frozen = 0
  private slowed = { scale: 1, left: 0 }

  at(delay: number, fn: () => void): void {
    const t = this.now + delay
    // kept latest first, so the next one due is at the end; equal times stay in the order they were asked for
    let lo = 0
    let hi = this.queue.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (this.queue[mid].t > t) lo = mid + 1
      else hi = mid
    }
    this.queue.splice(lo, 0, { t, fn })
  }

  /** The world holds its breath for `ms` of real time. */
  hold(ms: number): void {
    this.frozen = Math.max(this.frozen, ms / 1000)
  }

  slow(scale: number, seconds: number): void {
    this.slowed = { scale, left: seconds }
  }

  get slowing(): boolean {
    return this.slowed.left > 0
  }

  /** `real` seconds went by: runs what is due (callbacks may add more) and returns the game time they were worth. */
  step(real: number): number {
    let dt = real
    if (this.frozen > 0) {
      this.frozen -= real
      dt = 0
    } else if (this.slowed.left > 0) {
      this.slowed.left -= real
      dt *= this.slowed.scale
    }
    this.now += dt
    for (;;) {
      const next = this.queue.at(-1)
      if (!next || next.t > this.now) return dt
      this.queue.pop()
      next.fn()
    }
  }

  get busy(): boolean {
    return this.frozen > 0 || this.queue.length > 0
  }

  reset(): void {
    this.queue = []
    this.frozen = 0
    this.slowed.left = 0
  }
}
