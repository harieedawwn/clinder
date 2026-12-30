// Cel smoke and fire: round puffs, hard colour steps from white-hot to ash, one outline around the whole cloud, and holes
// that eat them away at the end. Opaque on purpose: no blending, so big clouds stay cheap on phones (and gl/soft.ts paints
// them at a lower resolution).
import * as THREE from 'three'
import { rgb, weld } from '../gl/geo'
import type { Shared } from '../gl/toon'
import { prune } from './debris'

/** Six steps each: hottest → embers → dark smoke → pale smoke. */
export const PALETTES = {
  fire: ['#fffbe2', '#ffe06a', '#ffac3a', '#ee6a34', '#7d5566', '#cdbfc4'],
  dust: ['#fff4d8', '#ffd98a', '#e2b07c', '#c29a7a', '#a68c84', '#dccdc0'],
  void: ['#fdf0ff', '#efb8ff', '#b878ff', '#6d3fd0', '#35215f', '#8f7cc0'],
  nuke: ['#ffffff', '#fff0a0', '#ffc044', '#f0713a', '#94505a', '#e8d6c8'],
  ice: ['#ffffff', '#dff8ff', '#8fe3f2', '#5aa7f0', '#4a5a9e', '#d6e6f4'],
  leaf: ['#f7ffe0', '#d4f58a', '#7fd37a', '#2f8f7a', '#4a5a5e', '#cfe0cc'],
} as const
export type Palette = keyof typeof PALETTES
const NAMES = Object.keys(PALETTES) as Palette[]

const VERT = /* glsl */ `
attribute vec4 aA;  // position, size
attribute vec4 aB;  // heat, holes, seed, palette
uniform float uLine;
varying vec3 vN, vP, vL;
varying vec4 vB;
void main() {
  vec3 p = position;
  float s = aB.z * 40.;
  float lump = 1. + .10 * sin(p.x * 5.2 + s) * sin(p.y * 4.7 + s * 1.7) + .07 * sin(p.z * 7.3 + s * .6);
  vec3 w = aA.xyz + p * lump * aA.w;
#ifdef HULL
  w += p * uLine * 1.7;
#endif
  vN = p; vP = w; vL = p; vB = aB;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`

const HOLES = /* glsl */ `
float holes(vec3 p, float s) {
  p = p * 2.3 + s * 17.;
  return .5 + .28 * sin(p.x * 1.7 + sin(p.y * 1.3)) + .26 * sin(p.y * 1.9 + sin(p.z * 1.6 + s)) * cos(p.z * 1.4 + p.x);
}`

const FRAG = /* glsl */ `
varying vec3 vN, vP, vL;
varying vec4 vB;
uniform vec3 uSun, uShade;
uniform vec3 uRamp[${NAMES.length * 6}];
uniform float uGain;
${HOLES}
vec3 ramp(int k) { return uRamp[k]; }
void main() {
  if (vB.y > 0. && holes(vL, vB.z) < vB.y) discard;
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vP);
  float face = max(dot(n, v), 0.);
  // hot inside, cooler toward the rim and the top
  float heat = vB.x + (face - .62) * .32 - max(n.y, 0.) * .06;
  int base = int(vB.w + .5) * 6;
  vec3 c;
  if (vB.x > .04) {
    float k = clamp((1. - heat) * 4.6, 0., 4.);
    c = ramp(base + int(floor(k)));
  } else c = ramp(base + 5);
  if (vB.x <= .3) {
    float d = dot(n, uSun);
    vec3 pale = mix(ramp(base + 4), ramp(base + 5), 1. - vB.x / .3);
    c = d > .55 ? mix(pale, vec3(1.), .22) : d > .0 ? pale : pale * uShade;
    c *= uGain;
  }
  gl_FragColor = vec4(c, 1.);
}`

const FRAG_HULL = /* glsl */ `
varying vec3 vL;
varying vec4 vB;
uniform vec3 uRamp[${NAMES.length * 6}];
${HOLES}
void main() {
  if (vB.y > 0. && holes(vL, vB.z) < vB.y) discard;
  int base = int(vB.w + .5) * 6 + (vB.x > .45 ? 3 : 4);
  vec3 c = uRamp[base];
  gl_FragColor = vec4(c * (vB.x > .45 ? vec3(.86, .7, .7) : vec3(.62, .56, .72)), 1.);
}`

export interface PuffOpts {
  size: number
  life: number
  palette: Palette
  /** Seconds until it starts. */
  delay?: number
  /** Share of its life spent burning before it is smoke. */
  burn?: number
  vx?: number
  vy?: number
  vz?: number
  /** Upward pull while it lives. */
  rise?: number
  drag?: number
  /** Puffs of a mushroom cap roll around this ring instead of flying free. */
  roll?: { x: number; z: number; r: number; a: number; tube: number; phase: number; spin: number; y0: number; climb: number; grow: number }
}
interface Puff extends Required<Omit<PuffOpts, 'roll' | 'palette'>> { x: number; y: number; z: number; t: number; seed: number; p: number; roll?: PuffOpts['roll'] }

const young = (p: Puff) => p.t < p.life

export class Smoke {
  readonly group = new THREE.Group()
  private list: Puff[] = []
  private geo = new THREE.InstancedBufferGeometry()
  private a: THREE.InstancedBufferAttribute
  private b: THREE.InstancedBufferAttribute

  constructor(shared: Shared, private cap = 170) {
    const ball = weld(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal'))
    this.geo.setIndex(ball.index)
    this.geo.setAttribute('position', ball.attributes.position)
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)
    this.geo.setAttribute('aA', this.a)
    this.geo.setAttribute('aB', this.b)
    this.geo.instanceCount = 0
    const uniforms = { ...shared, uRamp: { value: NAMES.flatMap((n) => PALETTES[n].map((h) => new THREE.Vector3(...rgb(h)))) } }
    const solid = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }))
    const hull = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG_HULL, defines: { HULL: 1 }, side: THREE.BackSide }))
    for (const m of [solid, hull]) {
      m.frustumCulled = false
      m.matrixAutoUpdate = false
      this.group.add(m)
    }
  }

  puff(x: number, y: number, z: number, o: PuffOpts): void {
    if (this.list.length >= this.cap) this.list.shift()
    this.list.push({ x, y, z, t: -(o.delay ?? 0), seed: Math.random(), p: NAMES.indexOf(o.palette), size: o.size, life: o.life, delay: 0, burn: o.burn ?? 0.35, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, rise: o.rise ?? 0.5, drag: o.drag ?? 3.4, roll: o.roll })
  }

  step(dt: number): boolean {
    if (!this.list.length) {
      this.group.visible = false
      return false
    }
    let n = 0
    for (const p of this.list) {
      p.t += dt
      if (p.t < 0) continue
      const k = p.t / p.life
      if (k >= 1) continue
      if (p.roll) {
        const r = p.roll
        const u = 1 - Math.exp(-2.6 * p.t)
        const ph = r.phase + r.spin * p.t
        const rad = r.r * (0.35 + 0.65 * u) * (1 + r.grow * p.t) + Math.cos(ph) * r.tube
        p.x = r.x + Math.cos(r.a) * rad
        p.z = r.z + Math.sin(r.a) * rad
        p.y = r.y0 + r.climb * u + Math.sin(ph) * r.tube * 0.8 + p.rise * p.t
      } else {
        const d = Math.exp(-p.drag * dt)
        p.vx *= d
        p.vy = p.vy * d + p.rise * dt
        p.vz *= d
        p.x += p.vx * dt
        p.y = Math.max(p.size * 0.25, p.y + p.vy * dt)
        p.z += p.vz * dt
      }
      const grow = 1 - Math.exp(-9 * k) * 0.8
      const size = p.size * grow * (1 - 0.35 * k ** 3)
      const heat = Math.max(0, 1 - k / p.burn)
      this.a.setXYZW(n, p.x, p.y, p.z, size)
      this.b.setXYZW(n, heat, k < 0.5 ? 0 : ((k - 0.5) / 0.5) ** 1.3 * 1.05, p.seed, p.p)
      n++
    }
    prune(this.list, young)
    this.geo.instanceCount = n
    this.group.visible = n > 0
    this.a.needsUpdate = true
    this.b.needsUpdate = true
    return true
  }

  /** Something to paint this frame. */
  get showing(): boolean {
    return this.group.visible
  }

  clear(): void {
    this.list = []
  }
}
