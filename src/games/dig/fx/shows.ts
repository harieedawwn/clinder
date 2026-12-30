// The choreographies of the trick bombs: what travels, falls, hops or beams before the ground gives way.
// Same contract as motions.ts, whose helpers they reuse (only inside functions: the two modules import each other).
import { STEP } from '../../../core/dig/bombs'
import type { HitCell } from '../../../core/dig/types'
import { playBlast } from '../../../lib/sfx/blasts'
import { cue } from '../../../lib/sfx/dig'
import type { BombView } from '../gl/bombs'
import type { Stage } from '../gl/stage'
import { cellX, cellZ } from '../gl/tiles'
import { fireball, front, hitCell, impact, radiusOf, share, windUp, type Motion } from './motions'
import type { Fx } from './presets'

interface Point { x: number; z: number }
const at = (i: number): Point => ({ x: cellX(i), z: cellZ(i) })
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

/** `f(0…1)` once a frame for `secs`, starting after `delay`. */
function tween(s: Stage, delay: number, secs: number, f: (p: number) => void): void {
  const n = Math.max(1, Math.ceil(secs * 60))
  for (let k = 0; k <= n; k++) s.at(delay + (k / n) * secs, () => f(k / n))
}

/** Each cell goes with the nearest impact point. */
function shareOut(cells: HitCell[], points: Point[]): HitCell[][] {
  const out: HitCell[][] = points.map(() => [])
  for (const c of cells) {
    const p = at(c.i)
    let best = 0
    points.forEach((q, k) => { if (dist(p, q) < dist(p, points[best])) best = k })
    out[best].push(c)
  }
  return out
}

/** A small bang at one of several points. */
function pop(s: Stage, p: Point, cells: HitCell[], fx: Fx, scale = 0.45): void {
  s.flat.spawn('star', p.x, 0.6, p.z, fx.star * 0.65, 0.14, '#ffe06a', '#ff9a3a')
  s.flat.spawn('ring', p.x, 0.06, p.z, 1.9, 0.35, '#fff8e6', '#ffc044', 0.2)
  fireball(s, p.x, p.z, fx, scale)
  s.sparks.burst(p.x, 0.5, p.z, Math.ceil(10 * share(s)), 10)
  s.rig.hit(0.3, 0.008)
  front(s, cells, fx, p.x, p.z)
}

/** Full impact where the bomb itself goes off, with the sound of its tier. */
function main(s: Stage, p: Point, r: number, fx: Fx, tier: 1 | 2 | 3 | 4 | 5, hot?: [string, string], scale = 1): void {
  playBlast(tier)
  impact(s, p.x, p.z, r, fx, hot)
  fireball(s, p.x, p.z, fx, scale)
}

/** Fire along the line: a fast front with a flash in every few cells. */
const lines: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  cue('fuse')
  windUp(s, bomb, fx.windup)
  s.at(fx.windup, () => {
    bomb?.dispose()
    main(s, o, 1.2, fx, 2, undefined, 0.6)
  })
  let end = fx.windup
  ev.cells.forEach((c, k) => {
    const p = at(c.i)
    const t = fx.windup + (Math.abs(p.x - o.x) + Math.abs(p.z - o.z)) * fx.wave
    end = Math.max(end, t)
    s.at(t, () => {
      hitCell(s, c, fx, o.x, o.z)
      if (k % 2 === 0) {
        s.flat.spawn('star', p.x, 0.5, p.z, 0.9, 0.12, '#fff6c8', fx.tint)
        s.sparks.burst(p.x, 0.4, p.z, Math.ceil(3 * share(s)), 8)
      }
    })
  })
  return { impact: fx.windup, next: Math.max(fx.windup + 0.16, end), end: end + 0.35 }
}

/** Little bombs leave the big one (or fall from the sky) and go off one after another. */
const strikes: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const fromSky = ev.shape === 'muabom'
  const points = [o, ...ev.centres.filter((c) => c !== ev.at).map(at)]
  const groups = shareOut(ev.cells, points)
  cue('fuse')
  windUp(s, bomb, fx.windup)
  s.at(fx.windup, () => {
    bomb?.dispose()
    main(s, o, 1.4, fx, fromSky ? 3 : 2, undefined, 0.7)
    front(s, groups[0], fx, o.x, o.z)
  })
  const step = fromSky ? 0.13 : 0.06
  const flight = fromSky ? 0.34 : 0.3
  let end = fx.windup
  points.slice(1).forEach((p, k) => {
    const start = fx.windup + 0.08 + k * step
    let mini: BombView | null = null
    s.at(start, () => {
      mini = s.bombs.make('phao', 0)
      mini.group.scale.setScalar(0.7)
    })
    tween(s, start, flight, (q) => {
      if (!mini) return
      const x = fromSky ? p.x - (1 - q) * 1.5 : o.x + (p.x - o.x) * q
      const z = fromSky ? p.z - (1 - q) : o.z + (p.z - o.z) * q
      mini.group.position.set(x, fromSky ? 7 * (1 - q * q) : Math.sin(q * Math.PI) * 2.2, z)
      mini.group.rotation.x = q * (fromSky ? 1 : 9)
    })
    s.at(start + flight, () => {
      mini?.dispose()
      cue('pop', k)
      pop(s, p, groups[k + 1], fx)
      if (k % 3 === 0) playBlast(1)
    })
    end = Math.max(end, start + flight + 0.15)
  })
  return { impact: fx.windup, next: end, end: end + 0.35 }
}

/** The drum rolls off the way it was pointed, flattening what it passes, and bursts against hard rock. */
const roll: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const [dx, dz] = STEP[ev.dir]
  const goal = at(ev.centres[0] ?? ev.at)
  const length = dist(o, goal)
  const along = (p: Point) => (p.x - o.x) * dx + (p.z - o.z) * dz
  const speed = 9
  const secs = Math.max(0.25, length / speed)
  cue('drill')
  windUp(s, bomb, fx.windup, 0.08)
  tween(s, fx.windup, secs, (q) => {
    if (!bomb) return
    const d = length * q * q
    bomb.group.position.set(o.x + dx * d, 0.05 + Math.abs(Math.sin(d * 3)) * 0.08, o.z + dz * d)
    bomb.group.rotation.x = -d * 3
    if (q * 30 % 2 < 1) s.smoke.puff(bomb.group.position.x - dx * 0.4, 0.2, bomb.group.position.z - dz * 0.4, { size: 0.24, life: 0.5, palette: 'dust', burn: 0.001, vx: -dx * 1.5, vz: -dz * 1.5, vy: 0.9 })
  })
  const total = fx.windup + secs
  const last: HitCell[] = []
  for (const c of ev.cells) {
    const d = along(at(c.i))
    if (d >= length - 1.5 || d < 0) last.push(c)
    else s.at(fx.windup + secs * Math.sqrt(d / Math.max(0.1, length)), () => {
      hitCell(s, c, fx, o.x, o.z)
      s.rig.hit(0.14, 0)
    })
  }
  s.at(total, () => {
    bomb?.dispose()
    main(s, goal, radiusOf(last, goal.x, goal.z), fx, 3)
  })
  const end = front(s, last, fx, goal.x, goal.z, total)
  return { impact: total, next: Math.max(total + 0.16, end), end: end + 0.35 }
}

/** One high hop to each landing spot. */
const hop: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const points = ev.centres.filter((c) => c !== ev.at).map(at)
  if (!points.length) points.push(o)
  const groups = shareOut(ev.cells, points)
  const secs = 0.27
  cue('fuse')
  windUp(s, bomb, fx.windup)
  points.forEach((p, k) => {
    const from = k ? points[k - 1] : o
    const start = fx.windup + k * secs
    tween(s, start, secs, (q) => {
      bomb?.group.position.set(from.x + (p.x - from.x) * q, Math.sin(q * Math.PI) * (2.1 - k * 0.3), from.z + (p.z - from.z) * q)
      bomb?.squash(q > 0.85 ? (q - 0.85) * 2.4 : -0.08)
    })
    s.at(start + secs, () => {
      cue('pop', k * 3)
      playBlast(k === points.length - 1 ? 3 : 1)
      if (k === points.length - 1) bomb?.dispose()
      pop(s, p, groups[k], fx, 0.6)
      s.hold(30)
    })
  })
  const total = fx.windup + points.length * secs
  return { impact: fx.windup + secs, next: total + 0.1, end: total + 0.45 }
}

/** The rocket climbs on its own smoke and comes down on the far side. */
const fly: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const goal = at(ev.centres[0] ?? ev.at)
  const secs = 0.4 + dist(o, goal) * 0.035
  cue('fuse')
  windUp(s, bomb, fx.windup, 0.05)
  cue('suck')
  tween(s, fx.windup, secs, (q) => {
    if (!bomb) return
    const k = q * q * (2 - q)
    const g = bomb.group.position
    g.set(o.x + (goal.x - o.x) * k, Math.sin(k * Math.PI) * 4.5, o.z + (goal.z - o.z) * k)
    bomb.group.rotation.y = Math.atan2(-(goal.x - o.x), -(goal.z - o.z))
    bomb.group.rotation.x = Math.cos(k * Math.PI) * 0.7
    s.smoke.puff(g.x, g.y + 0.25, g.z, { size: 0.24 + Math.random() * 0.14, life: 0.75, palette: 'fire', burn: 0.4, vy: 0.3, drag: 2 })
  })
  const total = fx.windup + secs
  s.at(total, () => {
    bomb?.dispose()
    main(s, goal, radiusOf(ev.cells, goal.x, goal.z), fx, 4, ['#ffd1ec', '#ff6fb0'])
  })
  const end = front(s, ev.cells, fx, goal.x, goal.z, total)
  return { impact: total, next: Math.max(total + 0.2, end), end: end + 0.5 }
}

/** Light gathers at the lens, then a bar of it crosses the whole map. */
const beam: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const [dx, dz] = STEP[ev.dir]
  const along = (p: Point) => Math.abs((p.x - o.x) * dx + (p.z - o.z) * dz)
  cue('suck')
  windUp(s, bomb, fx.windup, 0.22)
  tween(s, 0, fx.windup, (q) => {
    s.shared.uDim.value = q * 0.6
    if (Math.round(q * 40) % 6 === 0) s.flat.spawn('glow', o.x, 0.6, o.z, 0.5 + q * 1.6, 0.18, '#ffffff', fx.tint, 0.9)
  })
  let far = 1
  for (const c of ev.cells) far = Math.max(far, along(at(c.i)))
  s.at(fx.windup, () => {
    s.shared.uDim.value = 0
    main(s, o, 2, fx, 4, ['#ffffff', fx.tint], 0.5)
  })
  for (let d = 0; d <= far; d++)
    for (const side of d ? [-1, 1] : [1]) {
      const x = o.x + dx * d * side
      const z = o.z + dz * d * side
      for (const later of [0, 0.14, 0.28]) s.at(fx.windup + d * fx.wave + later, () => {
        s.flat.spawn('glow', x, 0.6, z, 1.7 - later * 2, 0.24, '#ffffff', fx.tint, 1)
        if (d % 2 === 0) s.sparks.burst(x, 0.5, z, Math.ceil(4 * share(s)), 9)
        s.rig.hit(0.3, 0)
      })
    }
  let end = fx.windup
  for (const c of ev.cells) {
    const t = fx.windup + along(at(c.i)) * fx.wave
    end = Math.max(end, t)
    // thrown out to the sides of the bar
    s.at(t, () => hitCell(s, c, fx, cellX(c.i) - Math.abs(dz) * Math.sign(cellX(c.i) - o.x || 1), cellZ(c.i) - Math.abs(dx) * Math.sign(cellZ(c.i) - o.z || 1)))
  }
  s.at(fx.windup + 0.45, () => bomb?.dispose())
  return { impact: fx.windup, next: end + 0.3, end: end + 0.55 }
}

/** The pile driver leaps and slams; the shock walks outward round the whole pit. */
const quake: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  tween(s, 0, fx.windup, (q) => {
    bomb?.group.position.set(o.x, q < 0.75 ? Math.sin((q / 0.75) * Math.PI / 2) * 2.4 : 2.4 * (1 - ((q - 0.75) / 0.25) ** 2), o.z)
  })
  const r = radiusOf(ev.cells, o.x, o.z)
  s.at(fx.windup, () => {
    bomb?.dispose()
    main(s, o, 1.4, fx, 4, ['#fff4d8', '#e2b07c'], 0.6)
    for (let k = 0; k < 3; k++) s.at(k * 0.14, () => {
      s.flat.spawn('ring', o.x, 0.07, o.z, r + 1 + k, 0.55, '#fff4d8', '#c29a7a', 0.1)
      s.rig.hit(0.7 - k * 0.15, 0.015)
    })
  })
  let end = fx.windup
  for (const c of ev.cells) {
    const p = at(c.i)
    const t = fx.windup + dist(o, p) * 0.07
    end = Math.max(end, t)
    s.at(t, () => {
      hitCell(s, c, fx, o.x, o.z)
      s.smoke.puff(p.x, 0.2, p.z, { size: 0.3, life: 0.6, palette: 'dust', burn: 0.001, vy: 1.4 })
    })
  }
  return { impact: fx.windup, next: end + 0.1, end: end + 0.5 }
}

/** Lightning (or a magnet's pull) reaches out to every vein, and each one answers. */
const arcs: Motion = (s, ev, fx, bomb) => {
  const o = at(ev.at)
  const magnet = ev.shape === 'tu'
  const points = [o, ...ev.centres.filter((c) => c !== ev.at).map(at)]
  const groups = shareOut(ev.cells, points)
  cue(magnet ? 'suck' : 'fuse')
  windUp(s, bomb, fx.windup, 0.2)
  if (magnet) s.debris.well = { x: o.x, y: 0.8, z: o.z, pull: 34 }
  s.at(fx.windup, () => {
    main(s, o, 1.6, fx, 3, ['#ffffff', fx.tint], 0.8)
    front(s, groups[0], fx, o.x, o.z)
    if (!magnet) bomb?.dispose()
  })
  let end = fx.windup + 0.2
  points.slice(1).forEach((p, k) => {
    const t = fx.windup + 0.12 + k * 0.09
    const hops = Math.max(3, Math.ceil(dist(o, p) * 1.5))
    s.at(t - 0.06, () => {
      for (let j = 1; j <= hops; j++) {
        const q = j / hops
        const jag = j === hops ? 0 : (Math.random() - 0.5) * (magnet ? 0.15 : 0.7)
        s.flat.spawn('glow', o.x + (p.x - o.x) * q + jag, 0.7, o.z + (p.z - o.z) * q - jag, 0.42, 0.16, '#ffffff', fx.tint, 1)
      }
    })
    s.at(t, () => {
      cue('pop', k)
      pop(s, p, groups[k + 1], fx, 0.4)
    })
    end = Math.max(end, t + 0.15)
  })
  if (magnet) s.at(end, () => {
    s.debris.well = null
    bomb?.dispose()
  })
  return { impact: fx.windup, next: end, end: end + 0.4 }
}

export const SHOWS: Record<'lines' | 'strikes' | 'roll' | 'hop' | 'fly' | 'beam' | 'quake' | 'arcs', Motion> = { lines, strikes, roll, hop, fly, beam, quake, arcs }


