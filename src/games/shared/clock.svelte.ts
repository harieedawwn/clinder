// A pausable countdown for timed stages. Reads `left` (ms) reactively; call tick-free: it owns one interval.
export class Clock {
  left = $state(0)
  running = $state(false)
  private endsAt = 0
  private id = 0
  private done: (() => void) | undefined

  constructor(ms = 0) {
    this.left = ms
  }

  start(ms: number, onzero?: () => void): void {
    this.stop()
    this.left = ms
    this.done = onzero
    this.resume()
  }

  pause(): void {
    if (!this.running) return
    this.left = Math.max(0, this.endsAt - Date.now())
    clearInterval(this.id)
    this.id = 0
    this.running = false
  }

  resume(): void {
    if (this.running || this.left <= 0) return
    this.endsAt = Date.now() + this.left
    this.running = true
    this.id = window.setInterval(() => {
      this.left = Math.max(0, this.endsAt - Date.now())
      if (this.left <= 0) {
        this.stop()
        this.done?.()
      }
    }, 100)
  }

  stop(): void {
    clearInterval(this.id)
    this.id = 0
    this.running = false
  }
}
