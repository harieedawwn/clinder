// Bomb casings, built in code. A model stands on y = 0 inside one cell and points to −z when it is aimed.
// Adding a bomb = one entry in MODELS; until then a type shows its tier's plain casing.
import * as THREE from 'three'
import { BOMBS, type BombId, type Lv } from '../../../core/dig/bombs'
import { ball, box, build, crystal, lathe, part, repaint, ring, tube, type Look } from './geo'

export const TIER_COL: Record<number, string> = { 1: '#a9b4c6', 2: '#6fcf7c', 3: '#5aa7f0', 4: '#a97bf0', 5: '#f6c044' }
const IRON = '#39405a'
const STEEL = '#a9b4c6'
const COPPER = '#d98d56'
const GOLD = '#f6c044'
const CREAM = '#fff0d2'

type Parts = THREE.BufferGeometry[]
const shiny: Look = { gloss: 1 }
const lamp: Look = { glow: 1 }

/** Rope that leans out of the cap, with a live tip. */
function fuse(out: Parts, y: number, lean = 1): void {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y, 0), new THREE.Vector3(0.02, y + 0.2, 0), new THREE.Vector3(0.17 * lean, y + 0.2, -0.06))
  out.push(part(new THREE.TubeGeometry(curve, 8, 0.028, 6), '#e8d3a4'))
  out.push(part(ball(0.06, 1).translate(0.17 * lean, y + 0.205, -0.06), '#ffb13d', lamp))
  out.push(part(ball(0.032, 1).translate(0.18 * lean, y + 0.225, -0.06), '#fff6c8', lamp))
}

function round(lv: Lv): Parts {
  const out: Parts = [part(ball(0.33, 3).translate(0, 0.34, 0), IRON, shiny)]
  out.push(part(tube(0.12, 0.14, 0.1).translate(0, 0.68, 0), STEEL, shiny), part(ring(0.125, 0.026).rotateX(Math.PI / 2).translate(0, 0.72, 0), '#c9d2e0', shiny))
  fuse(out, 0.72)
  if (lv >= 1) out.push(part(ring(0.33, 0.035, 36).rotateX(Math.PI / 2).translate(0, 0.34, 0), COPPER, shiny))
  if (lv === 2) {
    // fragmentation studs around the belt and the crown
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2
      out.push(part(crystal(0.05, 0.13).rotateZ(-Math.PI / 2).translate(0.32, 0, 0).rotateY(a).translate(0, 0.34, 0), CREAM, { flat: true }))
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3
      out.push(part(crystal(0.045, 0.12).rotateZ(-0.75).translate(0.22, 0.24, 0).rotateY(a).translate(0, 0.34, 0), CREAM, { flat: true }))
    }
  }
  return out
}

function drill(lv: Lv): Parts {
  const c = TIER_COL[2]
  const out: Parts = []
  const along = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2).translate(0, 0.3, 0)
  // bit: a cone whose flutes are painted as a spiral
  const bit = part(new THREE.CylinderGeometry(0.012, 0.25, 0.46, 24, 12).translate(0, 0.27, 0), '#dfe6f0', shiny)
  out.push(along(repaint(bit, (turn, y) => ((turn * 2 + y * 4.6) % 1 < 0.42 ? '#7d8aa6' : null))))
  out.push(along(part(tube(0.27, 0.27, 0.07).translate(0, 0.03, 0), lv === 2 ? GOLD : '#59658a', shiny)))
  // motor housing
  out.push(along(part(lathe([[0.001, -0.42], [0.17, -0.42], [0.25, -0.36], [0.26, -0.02], [0.001, -0.02]]), c, shiny)))
  out.push(along(repaint(part(tube(0.268, 0.268, 0.09, 24).translate(0, -0.13, 0), '#2f3a4d'), (turn) => ((turn * 8) % 1 < 0.5 ? '#ffd35a' : null))))
  out.push(along(part(tube(0.1, 0.13, 0.08).translate(0, -0.45, 0), '#59658a', shiny)))
  // skids keep it level
  for (const s of [-1, 1]) out.push(part(box(0.07, 0.06, 0.4, 0.028, 1).translate(s * 0.2, 0.04, 0.2), '#59658a'))
  if (lv >= 1) for (const s of [-1, 1]) out.push(part(tube(0.045, 0.045, 0.3, 10).rotateX(Math.PI / 2).translate(s * 0.25, 0.42, 0.24), COPPER, shiny), part(ball(0.05, 1).translate(s * 0.25, 0.42, 0.4), '#ffb13d', lamp))
  if (lv === 2) for (const s of [-1, 1]) out.push(part(new THREE.CylinderGeometry(0.008, 0.09, 0.24, 12).rotateX(-Math.PI / 2).translate(s * 0.31, 0.24, -0.06), '#dfe6f0', shiny))
  return out
}

function blackHole(lv: Lv): Parts {
  const c = TIER_COL[4]
  const y = 0.42
  const out: Parts = [part(ball(0.21, 3).translate(0, y, 0), '#170d2c', { gloss: 0.8 })]
  // the light bent around it, as two thin discs
  out.push(part(ring(0.245, 0.022, 36).rotateX(1.25).translate(0, y, 0), '#ffe2ff', lamp))
  out.push(part(ring(0.3, 0.018, 36).rotateX(1.25).translate(0, y, 0), '#d48bff', lamp))
  // gimbal
  out.push(part(ring(0.36, 0.034, 40).rotateZ(0.5).rotateY(0.6).translate(0, y, 0), c, shiny))
  out.push(part(ring(0.36, 0.03, 40).rotateY(Math.PI / 2 + 0.4).rotateZ(-0.35).translate(0, y, 0), lv === 2 ? GOLD : '#6b4bb0', shiny))
  out.push(part(lathe([[0.001, 0], [0.26, 0], [0.24, 0.07], [0.12, 0.11], [0.001, 0.11]]), '#4a3a78', shiny))
  for (let k = 0; k < 3; k++) out.push(part(box(0.06, 0.2, 0.09, 0.025, 1).rotateZ(-0.5).translate(0.24, 0.12, 0).rotateY(k * 2.094 + 0.5), '#6b4bb0', shiny))
  const shards = lv === 0 ? 2 : lv === 1 ? 4 : 7
  for (let k = 0; k < shards; k++) {
    const a = (k / shards) * Math.PI * 2 + 0.4
    out.push(part(crystal(0.035, 0.12).translate(Math.cos(a) * 0.42, y + 0.1 * Math.sin(a * 2) - 0.02, Math.sin(a) * 0.42), k % 2 ? '#8fe3f2' : '#e2c4ff', { flat: true, glow: 0.5 }))
  }
  return out
}

function nuke(lv: Lv): Parts {
  const out: Parts = []
  const lean = (g: THREE.BufferGeometry) => g.rotateX(0.16)
  const shell = part(lathe([[0.001, 0.12], [0.13, 0.12], [0.2, 0.18], [0.3, 0.32], [0.335, 0.5], [0.31, 0.68], [0.22, 0.83], [0.1, 0.92], [0.001, 0.94]], 32), '#e9a92f', shiny)
  out.push(lean(repaint(shell, (_t, y) => (y > 0.8 ? '#4a3d3a' : y < 0.24 ? '#4a3d3a' : null))))
  out.push(lean(part(ring(0.325, 0.03, 40).rotateX(Math.PI / 2).translate(0, 0.62, 0), '#fff0d2', shiny)))
  out.push(lean(part(ring(0.31, 0.03, 40).rotateX(Math.PI / 2).translate(0, 0.35, 0), '#fff0d2', shiny)))
  // tail: four fins inside a ring
  for (let k = 0; k < 4; k++) out.push(lean(part(box(0.2, 0.24, 0.035, 0.015, 1).translate(0.2, 0.13, 0).rotateY(k * (Math.PI / 2) + Math.PI / 4), '#c4572f', shiny)))
  out.push(lean(part(tube(0.3, 0.3, 0.09, 28).translate(0, 0.055, 0), '#4a3d3a', shiny)))
  // warning plate, facing the player
  const plate = (g: THREE.BufferGeometry, off: number) => lean(g.rotateX(Math.PI / 2 - 0.5).translate(0, 0.6, 0.27 + off))
  out.push(plate(part(tube(0.16, 0.16, 0.05, 28), '#ffe27a', shiny), 0))
  for (let k = 0; k < 3; k++) out.push(plate(part(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 8, 1, false, k * 2.094 - 0.52, 1.047), '#33282b'), 0.004))
  out.push(plate(part(tube(0.048, 0.048, 0.075, 14), '#ffe27a'), 0.004), plate(part(tube(0.028, 0.028, 0.085, 12), '#33282b'), 0.004))
  // glowing ports
  const ports = lv === 0 ? 2 : lv === 1 ? 4 : 6
  for (let k = 0; k < ports; k++) out.push(lean(part(ball(0.05, 1).translate(0.33, 0.49, 0).rotateY((k / ports) * Math.PI * 2 + 0.02), '#c9ff8a', lamp)))
  if (lv === 2) out.push(lean(part(ring(0.4, 0.028, 44).rotateX(Math.PI / 2 - 0.25).translate(0, 0.49, 0), '#d7ffa6', lamp)))
  return out
}

/** Plain casing in the tier's colour, bigger and with more hardware as the tier goes up. */
function plain(tier: number, lv: Lv): Parts {
  const c = TIER_COL[tier]
  const r = 0.26 + tier * 0.02
  const out: Parts = [part(ball(r, 3).translate(0, r + 0.02, 0), c, shiny)]
  for (let k = 0; k <= Math.min(2, tier - 1); k++) out.push(part(ring(r, 0.03, 36).rotateX(Math.PI / 2).rotateZ(k * 1.05).translate(0, r + 0.02, 0), IRON, shiny))
  out.push(part(tube(0.1, 0.13, 0.1).translate(0, r * 2 + 0.03, 0), IRON, shiny))
  if (tier >= 3) out.push(part(ball(0.07, 2).translate(0, r * 2 + 0.1, 0), '#fff6c8', lamp))
  else fuse(out, r * 2 + 0.06)
  if (lv > 0) out.push(part(ring(r * 1.12, 0.03, 36).rotateX(Math.PI / 2 - 0.35).translate(0, r + 0.02, 0), lv === 2 ? GOLD : COPPER, shiny))
  return out
}

const MODELS: Partial<Record<BombId, (lv: Lv) => Parts>> = { tron: round, khoan: drill, hoden: blackHole, hatnhan: nuke }

const cache = new Map<string, THREE.BufferGeometry>()

export function bombGeometry(id: BombId, lv: Lv): THREE.BufferGeometry {
  const key = id + lv
  let g = cache.get(key)
  if (!g) cache.set(key, (g = build(MODELS[id]?.(lv) ?? plain(BOMBS[id].tier, lv))))
  return g
}

export function disposeBombs(): void {
  for (const g of cache.values()) g.dispose()
  cache.clear()
}
