// The other twenty casings. Each reads as what it does (a bundle for a line, a cross for Chữ thập…), grows more
// ornate with the tier, and changes outline, not only trim, at level 3.
import * as THREE from 'three'
import type { BombId, Lv } from '../../../core/dig/bombs'
import { ball, box, crystal, lathe, part, repaint, ring, tube, type Look } from './geo'
import { fuse, TIER_COL, type Parts } from './kit'

const IRON = '#39405a'
const STEEL = '#a9b4c6'
const COPPER = '#d98d56'
const GOLD = '#f6c044'
const CREAM = '#fff0d2'
const RED = '#d8503f'
const WOOD = '#8a5a3c'
const shiny: Look = { gloss: 1 }
const lamp: Look = { glow: 1 }
const facet: Look = { flat: true, gloss: 0.8 }

const flat = (r: number, y: number, t: number, c: string) => part(ring(r, t, 36).rotateX(Math.PI / 2).translate(0, y, 0), c, shiny)
const orb = (r: number, y: number, c: string, look: Look = shiny) => part(ball(r, 3).translate(0, y, 0), c, look)
const trim = (lv: Lv) => (lv === 2 ? GOLD : COPPER)
const around = (n: number, f: (a: number, k: number) => void) => {
  for (let k = 0; k < n; k++) f((k / n) * Math.PI * 2, k)
}

/** A stick of dynamite standing up, centred on (x, z). */
function stick(out: Parts, x: number, z: number, h: number, r = 0.1, col = RED): void {
  out.push(part(tube(r, r, h, 18).translate(x, h / 2, z), col, { gloss: 0.3 }))
  out.push(part(tube(r * 1.06, r * 1.06, 0.045, 18).translate(x, h * 0.86, z), CREAM))
  out.push(part(tube(r * 1.06, r * 1.06, 0.045, 18).translate(x, h * 0.14, z), CREAM))
}

/** A dart: nose along +y from the base, four fins. */
function missile(r: number, h: number, body: string, nose: string): Parts {
  const out: Parts = [part(lathe([[0.001, 0.08], [r * 0.8, 0.08], [r, 0.18], [r, h * 0.62], [0.001, h * 0.62]]), body, shiny)]
  out.push(part(lathe([[r, h * 0.62], [r * 0.85, h * 0.78], [r * 0.45, h * 0.92], [0.001, h]]), nose, shiny))
  around(4, (a) => out.push(part(box(r * 1.3, h * 0.26, 0.04, 0.015, 1).translate(r * 1.2, h * 0.17, 0).rotateY(a + 0.4), trim(1), shiny)))
  return out
}

function pop(lv: Lv): Parts {
  // a fat festive cracker: red paper, gold collar
  const out: Parts = [part(tube(0.17, 0.2, 0.4, 24).translate(0, 0.2, 0), RED, { gloss: 0.4 })]
  out.push(flat(0.19, 0.08, 0.025, GOLD), flat(0.17, 0.34, 0.025, GOLD), part(tube(0.1, 0.16, 0.08).translate(0, 0.43, 0), CREAM))
  if (lv >= 1) stick(out, 0.24, 0.05, 0.3, 0.08)
  if (lv === 2) {
    stick(out, -0.24, 0.05, 0.3, 0.08)
    out.push(part(crystal(0.08, 0.16).translate(0, 0.45, 0), GOLD, facet))
  }
  fuse(out, lv === 2 ? 0.58 : 0.46)
  return out
}

function rope(lv: Lv): Parts {
  // sticks lying in a row, wrapped
  const out: Parts = []
  const rows = lv === 2 ? 3 : 2
  for (let k = 0; k < rows; k++) {
    const z = (k - (rows - 1) / 2) * 0.19
    out.push(part(tube(0.095, 0.095, 0.74, 16).rotateZ(Math.PI / 2).translate(0, 0.1, z), RED, { gloss: 0.3 }))
    for (const s of [-1, 1]) out.push(part(tube(0.1, 0.1, 0.05, 16).rotateZ(Math.PI / 2).translate(s * 0.34, 0.1, z), CREAM))
  }
  if (lv >= 1) out.push(part(tube(0.095, 0.095, 0.74, 16).rotateZ(Math.PI / 2).translate(0, 0.27, 0), RED, { gloss: 0.3 }))
  for (const s of [-0.17, 0.17]) out.push(part(box(0.09, lv ? 0.38 : 0.22, rows * 0.2 + 0.04, 0.035, 1).translate(s, lv ? 0.19 : 0.11, 0), trim(lv), shiny))
  fuse(out, lv ? 0.4 : 0.24)
  return out
}

function post(lv: Lv): Parts {
  // one tall pillar charge: the column it clears
  const h = [0.6, 0.68, 0.76][lv]
  const out: Parts = [part(box(0.5, 0.1, 0.5, 0.04, 1).translate(0, 0.05, 0), IRON, shiny)]
  stick(out, 0, 0, h, 0.15)
  if (lv >= 1) around(3, (a) => stick(out, Math.cos(a) * 0.21, Math.sin(a) * 0.21, h * 0.62, 0.075))
  if (lv === 2) out.push(flat(0.2, h * 0.7, 0.035, GOLD), flat(0.2, h * 0.42, 0.035, GOLD))
  out.push(part(tube(0.06, 0.1, 0.08).translate(0, h + 0.03, 0), STEEL, shiny))
  fuse(out, h + 0.05)
  return out
}

function cross(lv: Lv, turn: number, body: string): Parts {
  const len = [0.66, 0.74, 0.82][lv]
  const out: Parts = []
  for (const a of [0, Math.PI / 2]) {
    out.push(part(box(len, 0.22, 0.22, 0.09, 2).rotateY(a + turn).translate(0, 0.17, 0), body, shiny))
    for (const s of [-1, 1]) out.push(part(box(0.08, 0.26, 0.26, 0.03, 1).translate((s * len) / 2, 0, 0).rotateY(a + turn).translate(0, 0.17, 0), trim(lv), shiny))
  }
  out.push(orb(0.17, 0.3, IRON))
  out.push(orb(0.07, 0.47, '#fff6c8', lamp))
  if (lv === 2) around(4, (a) => out.push(part(crystal(0.06, 0.18).translate(Math.cos(a + turn + Math.PI / 4) * 0.22, 0.14, Math.sin(a + turn + Math.PI / 4) * 0.22), GOLD, facet)))
  return out
}

function cluster(lv: Lv): Parts {
  const out: Parts = [orb(0.21, 0.24, TIER_COL[2])]
  const mini = lv === 2 ? 7 : lv === 1 ? 5 : 4
  around(mini, (a) => {
    out.push(part(ball(0.12, 2).translate(Math.cos(a) * 0.3, 0.13, Math.sin(a) * 0.3), IRON, shiny))
    out.push(part(ball(0.035, 1).translate(Math.cos(a) * 0.3, 0.27, Math.sin(a) * 0.3), '#ffb13d', lamp))
  })
  out.push(flat(0.21, 0.24, 0.028, trim(lv)))
  if (lv === 2) out.push(orb(0.13, 0.5, IRON))
  fuse(out, lv === 2 ? 0.62 : 0.44)
  return out
}

function timer(lv: Lv): Parts {
  const out: Parts = [orb(0.3, 0.34, lv === 2 ? '#2f6f59' : '#3f8a63')]
  // a clock face turned to the player, two bells on top
  const face = (g: THREE.BufferGeometry, off: number) => g.rotateX(Math.PI / 2 - 0.45).translate(0, 0.4, 0.25 + off)
  out.push(part(face(tube(0.19, 0.19, 0.07, 32), 0), trim(lv), shiny), part(face(tube(0.155, 0.155, 0.08, 32), 0.004), CREAM))
  out.push(part(face(box(0.02, 0.02, 0.12, 0.008, 1).translate(0, 0.045, -0.05), 0.01), IRON), part(face(box(0.09, 0.02, 0.02, 0.008, 1).translate(0.04, 0.047, 0), 0.01), RED))
  for (const s of [-1, 1]) out.push(part(ball(0.09, 2).translate(s * 0.18, 0.66, 0), GOLD, shiny))
  out.push(part(box(0.04, 0.12, 0.04, 0.01, 1).translate(0, 0.68, 0), IRON))
  if (lv >= 1) out.push(flat(0.3, 0.34, 0.035, trim(lv)))
  if (lv === 2) around(3, (a) => stick(out, Math.cos(a + 1.6) * 0.34, Math.sin(a + 1.6) * 0.34, 0.38, 0.065))
  return out
}

function chain(lv: Lv): Parts {
  const out: Parts = [orb(0.24, 0.27, TIER_COL[3])]
  // links swung round it, a weight at every end
  const n = lv === 2 ? 4 : 3
  around(n, (a) => {
    for (let k = 0; k < 3; k++) {
      const d = 0.27 + k * 0.075
      out.push(part(ring(0.05, 0.016, 14).rotateX(k % 2 ? 0 : Math.PI / 2).translate(d, 0.14 - k * 0.02, 0).rotateY(a), STEEL, shiny))
    }
    out.push(part(ball(0.09, 2).translate(0.49, 0.1, 0).rotateY(a), IRON, shiny))
  })
  out.push(flat(0.245, 0.27, 0.03, trim(lv)))
  out.push(part(crystal(0.08, lv === 2 ? 0.28 : 0.18).translate(0, 0.48, 0), '#8fe3f2', { ...facet, glow: 0.5 }))
  return out
}

function magnet(lv: Lv): Parts {
  const out: Parts = []
  const R = 0.24
  const arc = new THREE.TorusGeometry(R, 0.11, 12, 28, Math.PI).translate(0, 0.42, 0)
  out.push(part(arc, RED, shiny))
  for (const s of [-1, 1]) {
    out.push(part(tube(0.11, 0.11, 0.3, 20).translate(s * R, 0.28, 0), RED, shiny), part(tube(0.115, 0.115, 0.14, 20).translate(s * R, 0.07, 0), '#e6ecf4', shiny))
  }
  out.push(part(tube(0.05, 0.05, 0.3).rotateZ(Math.PI / 2).translate(0, 0.3, 0), IRON, shiny), orb(0.11, 0.3, IRON))
  if (lv >= 1) for (const s of [-1, 1]) out.push(part(ring(0.125, 0.026).rotateX(Math.PI / 2).translate(s * R, 0.2, 0), trim(lv), shiny))
  if (lv === 2) {
    out.push(part(new THREE.TorusGeometry(R + 0.18, 0.03, 8, 30, Math.PI).translate(0, 0.42, 0), GOLD, shiny))
    around(5, (a) => out.push(part(crystal(0.035, 0.09).translate(Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.3 + 0.1), GOLD, facet)))
  }
  return out
}

function heat(lv: Lv): Parts {
  const h = [0.5, 0.58, 0.66][lv]
  const out: Parts = [part(lathe([[0.001, 0], [0.24, 0], [0.27, 0.08], [0.22, 0.16], [0.001, 0.16]]), IRON, shiny)]
  out.push(part(tube(0.19, 0.19, h, 24).translate(0, h / 2 + 0.1, 0), '#ffb13d', lamp))
  // cage and coil over the glowing core
  around(4, (a) => out.push(part(box(0.055, h + 0.04, 0.055, 0.018, 1).translate(0.215, h / 2 + 0.1, 0).rotateY(a + 0.785), TIER_COL[3], shiny)))
  for (let k = 1; k <= 2 + lv; k++) out.push(flat(0.205, 0.1 + (h * k) / (3 + lv), 0.022, RED))
  out.push(part(lathe([[0.001, h + 0.1], [0.24, h + 0.1], [0.14, h + 0.22], [0.001, h + 0.24]]), IRON, shiny))
  if (lv === 2) out.push(flat(0.34, 0.12, 0.04, GOLD), part(crystal(0.07, 0.2).translate(0, h + 0.22, 0), '#fff0a0', { ...facet, glow: 0.7 }))
  return out
}

function wave(lv: Lv): Parts {
  // a core inside spreading rings
  const out: Parts = [orb(0.15, 0.3, CREAM, { glow: 0.6 })]
  out.push(flat(0.26, 0.24, 0.045, TIER_COL[3]), flat(0.4, 0.09, 0.05, '#3f78c0'))
  if (lv >= 1) out.push(flat(0.17, 0.44, 0.032, TIER_COL[3]))
  if (lv === 2) out.push(flat(0.47, 0.04, 0.035, GOLD), part(ring(0.3, 0.022, 36).rotateZ(Math.PI / 2 - 0.3).translate(0, 0.3, 0), GOLD, shiny))
  out.push(part(tube(0.08, 0.14, 0.2).translate(0, 0.12, 0), IRON, shiny))
  return out
}

function roller(lv: Lv): Parts {
  // a spiked drum on its side, rolling toward −z
  const w = [0.42, 0.5, 0.6][lv]
  const y = 0.29
  const barrel = part(tube(0.27, 0.27, w, 28), WOOD, { gloss: 0.3 })
  repaint(barrel, (turn) => ((turn * 14) % 1 < 0.14 ? '#5e3a28' : null))
  const out: Parts = [part(barrel.rotateZ(Math.PI / 2).translate(0, y, 0), WOOD)]
  for (const s of [-1, 1]) out.push(part(ring(0.27, 0.035, 36).rotateY(Math.PI / 2).translate(s * (w / 2 - 0.04), y, 0), lv === 2 ? GOLD : STEEL, shiny), part(tube(0.09, 0.09, 0.08).rotateZ(Math.PI / 2).translate(s * (w / 2 + 0.03), y, 0), IRON, shiny))
  const spikes = lv === 0 ? 5 : 7
  around(spikes, (a) => {
    for (const x of lv === 2 ? [-0.16, 0, 0.16] : [0]) out.push(part(crystal(0.05, 0.13).translate(x, 0.25, 0).rotateX(a + x * 3).translate(0, y, 0), CREAM, facet))
  })
  out.push(part(crystal(0.08, 0.2).rotateX(-Math.PI / 2).translate(0, y, -0.28), TIER_COL[3], facet))
  return out
}

function bounce(lv: Lv): Parts {
  // a ball on a spring, leaning the way it will hop
  const out: Parts = []
  const coils = 3 + lv
  for (let k = 0; k < coils; k++) out.push(part(ring(0.19 - k * 0.012, 0.028, 28).rotateX(Math.PI / 2 - 0.12).translate(0, 0.04 + k * 0.065, -k * 0.016), lv === 2 ? GOLD : STEEL, shiny))
  const top = 0.04 + coils * 0.065 + 0.16
  const shell = part(ball(0.22, 3), TIER_COL[3], shiny)
  repaint(shell, (_t, y) => (Math.abs(y) < 0.055 ? CREAM : null))
  out.push(part(shell.translate(0, top, -0.09), TIER_COL[3], shiny))
  out.push(part(crystal(0.08, 0.17).rotateX(-Math.PI / 2 + 0.4).translate(0, top + 0.02, -0.29), RED, facet))
  if (lv === 2) for (const s of [-1, 1]) out.push(part(ball(0.11, 2).translate(s * 0.27, top - 0.08, -0.06), TIER_COL[3], shiny))
  return out
}

function rocket(lv: Lv): Parts {
  const along = (g: THREE.BufferGeometry, x = 0) => g.rotateX(-Math.PI / 2 + 0.2).translate(x, 0.34, 0.36)
  const out: Parts = missile(0.15, [0.74, 0.8, 0.86][lv], '#e8e2f4', TIER_COL[4]).map((g) => along(g))
  out.push(along(part(ring(0.155, 0.03).rotateX(Math.PI / 2).translate(0, 0.34, 0), trim(lv), shiny)))
  out.push(along(part(crystal(0.09, 0.17).rotateX(Math.PI).translate(0, 0.08, 0), '#ffb13d', { ...facet, glow: 1 })))
  if (lv === 2) for (const s of [-1, 1]) out.push(...missile(0.07, 0.48, GOLD, RED).map((g) => along(g, s * 0.24)))
  out.push(part(box(0.5, 0.08, 0.3, 0.03, 1).translate(0, 0.04, 0.12), IRON, shiny), part(box(0.08, 0.3, 0.08, 0.02, 1).translate(0, 0.18, 0.14), IRON, shiny))
  return out
}

function prism(lv: Lv): Parts {
  // crystals that eat coin light
  const out: Parts = [part(lathe([[0.001, 0], [0.34, 0], [0.3, 0.1], [0.001, 0.12]]), '#4a3a78', shiny)]
  out.push(part(crystal(0.17, [0.6, 0.68, 0.78][lv]).translate(0, 0.08, 0), '#8fe3f2', { ...facet, glow: 0.35 }))
  around(3 + lv * 2, (a, k) => out.push(part(crystal(0.08, k % 2 ? 0.34 : 0.26).rotateZ(-0.5).translate(0.2, 0.08, 0).rotateY(a), k % 2 ? '#e2c4ff' : '#ffd1ec', { ...facet, glow: 0.3 })))
  if (lv === 2) out.push(flat(0.34, 0.12, 0.035, GOLD), part(ring(0.3, 0.02, 40).rotateX(1.2).translate(0, 0.5, 0), GOLD, shiny))
  return out
}

function rain(lv: Lv): Parts {
  // a rack of little bombs under a canopy
  const y = 0.62
  const dome = part(new THREE.SphereGeometry(0.33, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), TIER_COL[4], shiny)
  repaint(dome, (turn) => ((turn * 4) % 1 < 0.5 ? CREAM : null))
  const out: Parts = [part(dome.translate(0, y, 0), TIER_COL[4]), flat(0.33, y, 0.025, trim(lv))]
  const n = 3 + lv
  around(n, (a) => {
    out.push(part(tube(0.012, 0.012, 0.5, 6).rotateZ(0.32).translate(0.24, 0.42, 0).rotateY(a), CREAM))
    out.push(part(lathe([[0.001, 0.02], [0.08, 0.07], [0.09, 0.15], [0.05, 0.22], [0.001, 0.23]]).translate(0.17, 0, 0).rotateY(a), IRON, shiny))
    out.push(part(ball(0.03, 1).translate(0.17, 0.25, 0).rotateY(a), '#ffb13d', lamp))
  })
  out.push(orb(0.11, 0.22, IRON))
  if (lv === 2) out.push(part(crystal(0.07, 0.17).translate(0, y + 0.19, 0), GOLD, facet))
  return out
}

function beam(lv: Lv): Parts {
  // an emitter pointing −z, its lens lit
  const y = 0.3
  const along = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2).translate(0, y, 0)
  const out: Parts = [along(part(lathe([[0.001, -0.3], [0.2, -0.3], [0.24, -0.18], [0.18, 0.08], [0.25, 0.26], [0.001, 0.26]]), '#e8e2f4', shiny))]
  out.push(along(part(tube(0.17, 0.17, 0.05, 28).translate(0, 0.28, 0), '#d48bff', lamp)))
  out.push(along(part(crystal(0.08, 0.18).translate(0, 0.28, 0), '#ffffff', { ...facet, glow: 1 })))
  for (let k = 0; k < 2 + lv; k++) out.push(along(part(ring(0.24 - k * 0.012, 0.028).rotateX(Math.PI / 2).translate(0, -0.22 + k * 0.13, 0), k % 2 ? GOLD : TIER_COL[4], shiny)))
  for (const s of lv === 2 ? [-1, 1] : []) out.push(part(crystal(0.07, 0.3).rotateX(-Math.PI / 2).translate(s * 0.3, y, 0.05), '#d48bff', { ...facet, glow: 0.6 }))
  out.push(part(box(0.3, 0.12, 0.36, 0.05, 1).translate(0, 0.06, 0.06), IRON, shiny))
  return out
}

function quake(lv: Lv): Parts {
  // a pile driver with a cracked striped weight
  const out: Parts = [part(lathe([[0.001, 0], [0.4, 0], [0.38, 0.08], [0.001, 0.1]]), '#59658a', shiny)]
  const head = part(tube(0.24, 0.3, 0.3, 6), '#7a5a9e', facet)
  repaint(head, (turn, y) => ((turn * 6 + y * 4) % 1 < 0.5 ? '#ffd35a' : null))
  out.push(part(head.translate(0, 0.32, 0), '#7a5a9e'))
  out.push(part(tube(0.08, 0.08, 0.28).translate(0, 0.6, 0), STEEL, shiny), part(box(0.42, 0.1, 0.1, 0.04, 1).translate(0, 0.74, 0), IRON, shiny))
  around(lv === 2 ? 6 : 3, (a) => out.push(part(box(0.07, 0.34, 0.07, 0.02, 1).rotateZ(0.55).translate(0.33, 0.2, 0).rotateY(a), trim(lv), shiny)))
  if (lv >= 1) out.push(flat(0.41, 0.09, 0.03, trim(lv)))
  if (lv === 2) for (const s of [-1, 1]) out.push(part(crystal(0.08, 0.22).translate(s * 0.2, 0.76, 0), GOLD, facet))
  return out
}

function twin(lv: Lv): Parts {
  // two halves of one bomb, mirrored
  const out: Parts = []
  const n = lv === 2 ? 3 : 2
  around(n, (a, k) => {
    const x = Math.cos(a) * 0.19
    const z = Math.sin(a) * 0.19
    out.push(part(ball(0.18, 3).translate(x, 0.2, z), k % 2 ? '#e8e2f4' : TIER_COL[4], shiny))
    out.push(part(ball(0.04, 1).translate(x, 0.41, z), '#ffb13d', lamp))
  })
  out.push(part(ring(0.38, 0.026, 44).rotateX(Math.PI / 2 - 0.3).translate(0, 0.24, 0), trim(lv), shiny))
  if (lv >= 1) out.push(part(crystal(0.07, 0.2).translate(0, 0.42, 0), '#8fe3f2', { ...facet, glow: 0.6 }))
  return out
}

function anti(lv: Lv): Parts {
  // a black stone held in three golden rings
  const y = 0.48
  const out: Parts = [part(new THREE.OctahedronGeometry(0.25, 0).scale(1, 1.3, 1).translate(0, y, 0), '#150a28', { flat: true, gloss: 1 })]
  out.push(part(new THREE.OctahedronGeometry(0.09, 0).translate(0, y + 0.36, 0), '#ff7ad9', { flat: true, glow: 1 }))
  const rings: [number, number][] = [[0.4, 0.2], [1.9, 1.1], [1.1, -0.9]]
  rings.slice(0, lv === 0 ? 2 : 3).forEach(([rx, rz]) => out.push(part(ring(0.38, 0.028, 48).rotateX(rx).rotateZ(rz).translate(0, y, 0), GOLD, shiny)))
  out.push(part(lathe([[0.001, 0], [0.34, 0], [0.3, 0.08], [0.12, 0.14], [0.001, 0.14]]), '#2c1c4a', shiny), flat(0.33, 0.03, 0.028, GOLD))
  if (lv >= 1) around(4, (a) => out.push(part(crystal(0.045, 0.2).rotateZ(-0.3).translate(0.32, 0.08, 0).rotateY(a), '#ff7ad9', { ...facet, glow: 0.7 })))
  if (lv === 2) around(6, (a) => out.push(part(new THREE.OctahedronGeometry(0.05, 0).translate(Math.cos(a) * 0.48, y + Math.sin(a * 3) * 0.14, Math.sin(a) * 0.48), '#ffe2ff', { flat: true, glow: 0.8 })))
  return out
}

export const CASINGS: Partial<Record<BombId, (lv: Lv) => Parts>> = {
  phao: pop, day: rope, cot: post,
  chuthap: (lv) => cross(lv, 0, TIER_COL[2]), cheo: (lv) => cross(lv, Math.PI / 4, '#2f8f7a'), chum: cluster, hengio: timer,
  daychuyen: chain, tu: magnet, nhiet: heat, song: wave, lan: roller, nay: bounce,
  tenlua: rocket, phale: prism, muabom: rain, tia: beam, diachan: quake, nhanban: twin,
  phanvatchat: anti,
}
