// How a bomb goes off: anticipation → impact → aftermath. Each motion schedules cell hits and effects on the stage clock
// and returns when the next bomb may start and when the ground has settled (seconds).
import { STEP } from '../../../core/dig/bombs'
import type { DigEvent, HitCell } from '../../../core/dig/types'
import { FLOOR } from '../../../core/dig/terrain'
import { cue } from '../../../lib/sfx/dig'
import { NUKE_LEAD, playBlast } from '../../../lib/sfx/blasts'
import { rgb } from '../gl/geo'
import { GOLD, GROUND } from '../gl/palette'
import type { BombView } from '../gl/bombs'
import type { Stage } from '../gl/stage'
import { cellX, cellZ } from '../gl/tiles'
import type { Fx } from './presets'
import { SHOWS } from './shows'
import type { Palette } from './smoke'

export type Blast = Extract<DigEvent, { e: 'exploded' }>
export interface Timing { next: number; end: number; impact: number }
export type Motion = (s: Stage, ev: Blast, fx: Fx, bomb: BombView | null) => Timing

const ORE_COL = rgb(GOLD)
const strata = new Map(Object.entries(GROUND).map(([k, g]) => [Number(k), [g.cap, ...g.layers].map(rgb)]))
export const share = (s: Stage) => (s.reduced ? 0.4 : [0.45, 0.7, 1][s.quality])

/** Everything that happens when the blast reaches one cell. */
export function hitCell(s: Stage, c: HitCell, fx: Fx, ox: number, oz: number, power = fx.power): void {
  const x = cellX(c.i)
  const z = cellZ(c.i)
  const n = Math.ceil(fx.debris * share(s))
  if (c.kind === FLOOR) {
    const ink = s.board.take(c.i)
    if (ink) s.debris.burst(x, 0.3, z, n, s.inks[ink - 1], power, ox, oz, 0.24)
    return
  }
  const cols = strata.get(c.kind)!
  const h = s.terrain.height[c.i]
  s.terrain.hit(c.i, c.peeled, c.broke)
  const left = c.broke ? n : Math.ceil(n * 0.5)
  for (let k = 0; k < left; k++) s.debris.burst(x, h, z, 1, c.kind === 4 && k === 0 ? ORE_COL : cols[k % cols.length], power, ox, oz, c.broke ? 0.22 : 0.15)
  if (c.broke && Math.random() < 0.55 * share(s)) s.smoke.puff(x, 0.2, z, { size: 0.34 + Math.random() * 0.16, life: 0.6 + Math.random() * 0.4, palette: 'dust', burn: 0.001, vx: (x - ox) * 0.5, vz: (z - oz) * 0.5, vy: 0.8, rise: 0.4 })
}

/** Cells break in a front that runs outward from (ox, oz). */
export function front(s: Stage, cells: HitCell[], fx: Fx, ox: number, oz: number, delay = 0): number {
  let end = 0
  for (const c of cells) {
    const t = delay + Math.hypot(cellX(c.i) - ox, cellZ(c.i) - oz) * fx.wave
    end = Math.max(end, t)
    s.at(t, () => hitCell(s, c, fx, ox, oz))
  }
  return end
}

export const radiusOf = (cells: HitCell[], ox: number, oz: number) => cells.reduce((r, c) => Math.max(r, Math.hypot(cellX(c.i) - ox, cellZ(c.i) - oz)), 0.8) + 0.5

/** Fire that jumps out, slows at once and turns to smoke. */
export function fireball(s: Stage, x: number, z: number, fx: Fx, scale = 1, palette: Palette = fx.palette): void {
  const n = Math.ceil(fx.puffs * scale * share(s))
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.7
    const v = fx.spread * scale * (k % 3 === 0 ? 0.25 : 0.55 + Math.random() * 0.6)
    s.smoke.puff(x + Math.cos(a) * 0.15, 0.3, z + Math.sin(a) * 0.15, {
      size: fx.puff * scale * (0.65 + Math.random() * 0.6), life: fx.smoke * (0.7 + Math.random() * 0.5), palette, burn: 0.34 + Math.random() * 0.16,
      vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.2 + Math.random() * fx.spread * 0.55, rise: 0.8, drag: 3.7,
    })
  }
}

/** Freeze, light, star, ring, shake: the frame where it goes off. */
export function impact(s: Stage, x: number, z: number, r: number, fx: Fx, hot: [string, string] = ['#ffe06a', '#ff9a3a']): void {
  s.flat.spawn('star', x, 0.7, z, fx.star, 0.15, hot[0], hot[1])
  s.flare(x, z, r + fx.reach, fx.light, 0.42)
  s.sparks.burst(x, 0.5, z, Math.ceil(fx.sparks * share(s)), 9 + fx.star * 2.4)
  s.at(0.03, () => s.flat.spawn('ring', x, 0.06, z, r + fx.ring, 0.5, '#fff8e6', hot[0], 0.2))
  if (fx.glow) s.flat.spawn('glow', x, 0.9, z, r * 0.95, 0.5, hot[0], hot[1], fx.glow)
  s.rig.hit(fx.shake, fx.kick)
  if (fx.flash && !s.reduced) s.post.flash(fx.flash)
  if (fx.ripple && !s.reduced) {
    const c = s.rig.screen(x, 0, z)
    const box = s.size
    s.post.ripple(c.x / box.w, 1 - c.y / box.h, fx.ripple, box.w / box.h)
  }
  s.hold(fx.stop)
}

/** The casing swells, squashes and flickers white, faster and faster. */
export function windUp(s: Stage, bomb: BombView | null, secs: number, swell = 0.16): void {
  if (!bomb) return
  const n = Math.ceil(secs * 60)
  for (let k = 0; k <= n; k++) {
    s.at((k / n) * secs, () => {
      const p = k / n
      bomb.squash(Math.sin(p * p * 22) * 0.13 * (0.4 + p) - p * 0.06)
      bomb.group.scale.multiplyScalar(1 + p * p * swell)
      bomb.flash = p > 0.35 && Math.sin(p * p * 40) > 0.25 ? 0.75 : 0
    })
  }
}

const burst: Motion = (s, ev, fx, bomb) => {
  const x = cellX(ev.at)
  const z = cellZ(ev.at)
  cue('fuse')
  windUp(s, bomb, fx.windup)
  const r = radiusOf(ev.cells, x, z)
  s.at(fx.windup, () => {
    bomb?.dispose()
    playBlast(fx.stop >= 95 ? 4 : fx.stop >= 75 ? 3 : fx.stop >= 55 ? 2 : 1)
    impact(s, x, z, r, fx)
    fireball(s, x, z, fx)
    // far impact points (minis, strikes) get their own small bursts
    for (const c of ev.centres) if (c !== ev.at) s.at(0.05 + Math.random() * 0.1, () => {
      s.flat.spawn('star', cellX(c), 0.6, cellZ(c), fx.star * 0.6, 0.13, '#ffe06a', '#ff9a3a')
      fireball(s, cellX(c), cellZ(c), fx, 0.5)
    })
  })
  const end = front(s, ev.cells, fx, x, z, fx.windup)
  return { impact: fx.windup, next: Math.max(fx.windup + 0.16, end), end: Math.max(end, fx.windup) + 0.35 }
}

/** The bit spins up, dives into the wall and chews through it cell by cell. */
const drill: Motion = (s, ev, fx, bomb) => {
  const [dx, dz] = STEP[ev.dir]
  const x = cellX(ev.at)
  const z = cellZ(ev.at)
  const along = (i: number) => (cellX(i) - x) * dx + (cellZ(i) - z) * dz
  const cells = [...ev.cells].sort((a, b) => along(a.i) - along(b.i))
  const far = Math.max(0.6, ...cells.map((c) => along(c.i)))
  const start = Math.min(far, ...cells.filter((c) => c.kind !== FLOOR).map((c) => Math.max(0, along(c.i) - 0.5)))
  // fast across the pit, slower while it bites
  const when = (d: number) => fx.windup + (d <= start ? d * 0.03 : start * 0.03 + (d - start) * fx.wave)
  const total = when(far)
  cue('drill')
  const n = Math.ceil(total * 60)
  for (let k = 0; k <= n; k++) {
    s.at((k / n) * total, () => {
      if (!bomb) return
      const t = (k / n) * total
      const back = t < fx.windup ? -0.22 * Math.sin((t / fx.windup) * Math.PI * 0.5) : 0
      const d = t < fx.windup ? back : t < when(start) ? (start * (t - fx.windup)) / Math.max(0.001, when(start) - fx.windup) : start + (t - when(start)) / fx.wave
      const jit = (Math.random() - 0.5) * 0.06
      bomb.group.position.x = x + dx * d + dz * jit
      bomb.group.position.z = z + dz * d + dx * jit
      bomb.group.position.y = 0.05 + Math.abs(jit)
      bomb.group.rotation.z = Math.sin(t * 70) * 0.14
      if (k % 3 === 0) s.smoke.puff(x + dx * (d - 0.6), 0.25, z + dz * (d - 0.6), { size: 0.17 + Math.random() * 0.1, life: 0.4, palette: 'dust', burn: 0.001, vx: -dx * 2.4 + jit * 14, vz: -dz * 2.4 + jit * 14, vy: 1.3 })
    })
  }
  for (const c of cells) {
    s.at(when(Math.max(0, along(c.i) - 0.35)), () => {
      const cx = cellX(c.i)
      const cz = cellZ(c.i)
      // rubble is thrown back out of the tunnel and to the sides
      hitCell(s, c, fx, cx + dx * 0.8 + (Math.random() - 0.5) * 1.6, cz + dz * 0.8 + (Math.random() - 0.5) * 1.6)
      if (c.kind === FLOOR) return
      s.sparks.burst(cx - dx * 0.4, 0.35, cz - dz * 0.4, Math.ceil(5 * share(s)), 8)
      s.rig.hit(0.2, 0)
      s.hold(16)
    })
  }
  s.at(total, () => {
    const ex = x + dx * far
    const ez = z + dz * far
    bomb?.dispose()
    playBlast(2)
    impact(s, ex, ez, 0.9, fx)
    fireball(s, ex, ez, fx, 0.75, 'fire')
  })
  return { impact: total, next: total + 0.14, end: total + 0.4 }
}

/** Light dims, everything loose spirals in, the ground is dragged after it, a beat of nothing, then it lets go. */
const voidPull: Motion = (s, ev, fx, bomb) => {
  const x = cellX(ev.at)
  const z = cellZ(ev.at)
  const hot: [string, string] = ['#f3c4ff', '#a45cf0']
  const T = fx.windup
  const r = radiusOf(ev.cells.filter((c) => c.kind !== FLOOR || c.ink), x, z)
  cue('suck')
  s.debris.well = { x, y: 0.7, z, pull: 60 }
  const n = Math.ceil(T * 60)
  for (let k = 0; k <= n; k++) {
    s.at((k / n) * T, () => {
      const p = k / n
      s.shared.uDim.value = Math.min(1, p * 2.2) * 0.85
      if (bomb) {
        bomb.group.position.y = 0.6 * Math.min(1, p * 2) + Math.sin(p * 30) * 0.02
        bomb.group.rotation.y = p * p * 26
        // swells while it feeds, then collapses to a point
        bomb.group.scale.setScalar(p < 0.88 ? 1 + p * p * 2.6 : Math.max(0.05, 3 * (1 - (p - 0.88) / 0.12)))
      }
      if (k % 3 === 0 && p < 0.85) {
        // streaks of torn air
        const a = Math.random() * Math.PI * 2
        const d = r + 0.8
        s.smoke.puff(x + Math.cos(a) * d, 0.35, z + Math.sin(a) * d, { size: 0.16 + Math.random() * 0.14, life: 0.42, palette: 'void', burn: 0.9, vx: -Math.cos(a) * d * 4.6 - Math.sin(a) * 5, vz: -Math.sin(a) * d * 4.6 + Math.cos(a) * 5, vy: 0.6, drag: 1.6 })
      }
      if (k % 8 === 0) s.rig.hit(0.12 + p * 0.16, -0.004)
    })
  }
  for (const c of ev.cells) {
    const d = Math.hypot(cellX(c.i) - x, cellZ(c.i) - z)
    if (c.kind === FLOOR) {
      s.at(0.12 + d * 0.05, () => s.board.pull(c.i, x, z, 0))
      continue
    }
    for (let k = 1; k <= 6; k++) s.at(T * 0.35 + k * 0.05 + d * 0.03, () => s.terrain.tug(c.i, (k / 6) * (0.6 + Math.random() * 0.4)))
    // the core of the blast is already flying inward before it lets go
    if (d < r * 0.75) s.at(T * 0.62 + d * 0.05, () => hitCell(s, c, fx, 2 * cellX(c.i) - x, 2 * cellZ(c.i) - z, 1.6))
  }
  s.at(T * 0.9, () => s.hold(110))
  s.at(T, () => {
    s.debris.well = null
    s.shared.uDim.value = 0
    bomb?.dispose()
    playBlast(4)
    impact(s, x, z, r, fx, hot)
    fireball(s, x, z, fx)
    s.at(0.1, () => s.flat.spawn('ring', x, 0.06, z, r + fx.ring + 1.6, 0.6, '#f3c4ff', '#7a45d8', 0.12))
  })
  const rest = ev.cells.filter((c) => c.kind !== FLOOR && Math.hypot(cellX(c.i) - x, cellZ(c.i) - z) >= r * 0.75)
  const end = front(s, rest, fx, x, z, T + 0.02)
  return { impact: T, next: Math.max(T + 0.2, end), end: Math.max(T, end) + 0.5 }
}

/** Darkness and a fly-in, white, then a slow wall of fire and a mushroom that stands over the crater. */
const nuke: Motion = (s, ev, fx, bomb) => {
  const x = cellX(ev.at)
  const z = cellZ(ev.at)
  const T = NUKE_LEAD
  const r = radiusOf(ev.cells, x, z)
  const q = share(s)
  playBlast(5, { lead: true })
  windUp(s, bomb, T, 0.3)
  const n = Math.ceil(T * 30)
  for (let k = 0; k <= n; k++) s.at((k / n) * T, () => {
    s.shared.uDim.value = Math.min(1, (k / n) * 1.5) * 0.9
    if (k % 5 === 0) s.rig.hit(0.1 + (k / n) * 0.18, 0.002)
  })
  s.at(T, () => {
    s.shared.uDim.value = 0
    bomb?.dispose()
    impact(s, x, z, r, fx, ['#fff0a0', '#ffb040'])
    s.flare(x, z, r + fx.reach, fx.light, 1.1, 1)
    s.slow(0.42, 0.75)
    // drop toward the horizon so the cloud stands up, then climb back
    s.rig.cinema(0.56, 0.8)
    s.at(2.5, () => s.rig.cinema(null))
    // the ball: slow, huge puffs around a white core
    for (let k = 0; k < Math.ceil(16 * q); k++) {
      const a = (k / (16 * q)) * Math.PI * 2
      const v = 5.5 + Math.random() * 4
      s.smoke.puff(x, 0.5, z, { size: 1.05 + Math.random() * 0.7, life: 1.5 + Math.random() * 0.6, palette: 'nuke', burn: 0.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + Math.random() * 2.4, drag: 3.6, rise: 0.4 })
    }
    // skirt racing along the ground behind the shockwave
    for (let k = 0; k < Math.ceil(26 * q); k++) {
      const a = (k / (26 * q)) * Math.PI * 2 + Math.random() * 0.12
      const v = 15 + Math.random() * 4
      s.smoke.puff(x + Math.cos(a) * 0.8, 0.25, z + Math.sin(a) * 0.8, { delay: 0.05, size: 0.62 + Math.random() * 0.35, life: 1.3 + Math.random() * 0.5, palette: 'dust', burn: 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.3, drag: 3.1, rise: 0.25 })
    }
    // stem
    for (let k = 0; k < Math.ceil(16 * q); k++) {
      const a = Math.random() * Math.PI * 2
      s.smoke.puff(x + Math.cos(a) * 0.3, 0.3, z + Math.sin(a) * 0.3, { delay: 0.18 + k * 0.03, size: 0.62 + Math.random() * 0.3, life: 3.1 - k * 0.03, palette: 'nuke', burn: 0.55, vy: 1.6 + (k / 16) * 6.5, drag: 1.7, rise: 0.35 })
    }
    // cap: puffs rolling around a rising ring
    const cap = Math.ceil(30 * q)
    for (let k = 0; k < cap; k++) {
      const a = (k / cap) * Math.PI * 2
      s.smoke.puff(x, 1, z, { delay: 0.12, size: 1.0 + Math.random() * 0.45, life: 3 + Math.random() * 0.5, palette: 'nuke', burn: 0.6, rise: 0.22, roll: { x, z, r: 1.75, a, tube: 0.55, phase: (k * 2.4) % 6.28, spin: 2.3, y0: 0.8, climb: 4.1, grow: 0.12 } })
    }
    for (let k = 0; k < Math.ceil(7 * q); k++) s.smoke.puff(x, 1, z, { delay: 0.12, size: 1.15, life: 3, palette: 'nuke', burn: 0.66, rise: 0.22, roll: { x, z, r: 0.5, a: k * 0.9, tube: 0.3, phase: 1.4, spin: 0, y0: 1.15, climb: 4.3, grow: 0.05 } })
    s.at(0.22, () => s.flat.spawn('ring', x, 0.06, z, r + fx.ring + 3, 0.9, '#ffffff', '#ffd98a', 0.1))
    for (let k = 1; k <= 5; k++) s.at(k * 0.16, () => s.rig.hit(0.62 - k * 0.09, 0.012))
  })
  const end = front(s, ev.cells, fx, x, z, T + 0.05)
  return { impact: T, next: Math.max(T + 0.6, end), end: Math.max(T, end) + 1.5 }
}

export const MOTIONS: Record<Fx['motion'], Motion> = { burst, drill, void: voidPull, nuke, ...SHOWS }
