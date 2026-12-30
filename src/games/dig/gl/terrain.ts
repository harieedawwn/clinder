// The ground as the player sees it: its own copy of the world, so blasts can break it cell by cell while the engine has
// already moved on. One instanced mesh per kind (plus its outline).
import * as THREE from 'three'
import type { BiomeId } from '../../../core/dig/biomes'
import { FLOOR, LAYERS, type World } from '../../../core/dig/terrain'
import { rgb } from './geo'
import { GROUND, LOOKS } from './palette'
import { columnGeometry } from './terrainGeo'
import { LIGHT, SIZE, type Shared } from './toon'

const HEAD = /* glsl */ `
attribute vec3 color, aHull, aTag;
attribute vec2 aMat;
attribute vec3 iCell;   // x, z, seed
attribute vec4 iState;  // height, layers left, flash, squash
uniform float uH, uLayers, uLine, uTall;
varying vec3 vC, vN, vP;
varying vec2 vMat;
varying float vY;
varying vec4 vS;        // layers left, flash, seed, detail?
vec3 spin(vec3 p, float q) {
  return q < .5 ? p : q < 1.5 ? vec3(p.z, p.y, -p.x) : q < 2.5 ? vec3(-p.x, p.y, -p.z) : vec3(-p.z, p.y, p.x);
}
void main() {
  float q = floor(iCell.z * 4.);
  float variant = floor(fract(iCell.z * 7.31) * 4.);
  bool detail = aTag.x > .5;
  float show = iState.x <= 0. ? 0. : 1.;
  if (detail) {
    if (aTag.y > .5 && abs(aTag.y - variant) > .5) show = 0.;
    if (aTag.x < 1.5 && iState.y < uLayers - .5) show = 0.;
  }
  vec3 p = spin(position, q);
  p.xz *= 1. + iState.w;
  p.y = aTag.z * iState.x * uTall + p.y;
  vY = p.y / uTall;
#ifdef HULL
  p += spin(aHull, q) * uLine * (detail ? .42 : 1.);
#endif
  p.xz += iCell.xy;
  vC = color; vMat = aMat;
  vN = spin(normal, q);
  vP = p;
  vS = vec4(iState.y, iState.z, iCell.z, detail ? 1. : 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  if (show < .5) gl_Position = vec4(2., 2., 2., 1.);
}`

const STRATA = /* glsl */ `
uniform vec3 uCap;
uniform vec3 uStrata[8];
uniform float uLayers, uH;
vec3 strata(vec3 p, vec3 n, float left, float seed) {
  float along = p.x * 1.0 + p.z * 1.0;
  float wave = sin(along * 5.1 + 1.) * .022 + sin(along * 11.7) * .012;
  float step1 = uH / uLayers;
  float k = clamp(floor((p.y + wave) / step1), 0., uLayers - 1.);
  k = min(k, max(left - 1., 0.));
  vec3 c = uStrata[0];
  for (int i = 1; i < 8; i++) if (float(i) <= k) c = uStrata[i];
  bool whole = left > uLayers - .5;
  float top = left * step1;
  if (n.y > .5) c = whole ? uCap : mix(c, vec3(1.), .06);
  else if (whole) {
    // the cap drips over the edge
    float drip = .085 + .035 * sin(along * 9. + seed * 6.) + .02 * sin(along * 23.);
    if (p.y > uH - drip) c = uCap;
  }
  return c;
}`

const FRAG = /* glsl */ `
varying vec3 vC, vN, vP;
varying vec2 vMat;
varying vec4 vS;
varying float vY;
${LIGHT}
${STRATA}
float crack(vec2 g, float seed) {
  // a few broken lines through the cell, more after every hit
  vec2 f = fract(g) - .5;
  float a = seed * 6.28;
  mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
  f = r * f;
  float z = abs(f.y + .09 * sign(sin(f.x * 21.)) * fract(f.x * 3.3) + .05 * sin(f.x * 9.));
  float w = abs(f.x - .12 + .1 * sin(f.y * 13.) + .04 * sign(sin(f.y * 30.)));
  return min(z, f.y > 0. ? w : 1.);
}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vP);
  vec2 g = vP.xz + N * .5;
  vec3 base = vC;
  if (vS.w < .5) {
    base = strata(vec3(vP.x, vY, vP.z), n, vS.x, vS.z);
    base *= 1. + (vS.z - .5) * .09;
    // enamel: each block is lighter toward the sun, and dark where it meets its neighbours
    vec2 f = fract(g) - .5;
    if (n.y > .4) base *= 1. + dot(f, normalize(uSun.xz)) * .3;
    base *= mix(.58, 1., smoothstep(0., .42, vY));
    if (vS.x < uLayers - .5 && n.y > .7) base = mix(base * vec3(.56, .5, .66), base, smoothstep(.022, .034, crack(g, vS.z)));
  }
  vec3 c = toon(base, n, vP, v, vMat);
  float m = markAt(floor(g));
  if (m > 2.5) {
    vec2 f = fract(g), cell = floor(g);
    float w = .075;
    bool edge = (f.x < w && markAt(cell + vec2(-1., 0.)) < 2.5) || (f.x > 1. - w && markAt(cell + vec2(1., 0.)) < 2.5)
             || (f.y < w && markAt(cell + vec2(0., -1.)) < 2.5) || (f.y > 1. - w && markAt(cell + vec2(0., 1.)) < 2.5);
    c = mix(c, uMarkCol, n.y > .5 ? .42 : .22);
    if (edge && n.y > .5) c = mix(uMarkCol, vec3(1.), .55);
  }
  gl_FragColor = vec4(mix(c, vec3(1., .96, .86), vS.y), 1.);
}`

const FRAG_HULL = /* glsl */ `
varying vec3 vC, vP, vN;
varying vec4 vS;
varying float vY;
${STRATA}
uniform float uGain, uDim;
void main() {
  vec3 base = vS.w < .5 ? strata(vec3(vP.x, vY, vP.z), vec3(0.), vS.x, vS.z) : vC;
  gl_FragColor = vec4(base * vec3(.42, .35, .48) * uGain * (1. - .5 * uDim), 1.);
}`

interface Batch {
  state: THREE.InstancedBufferAttribute
  solid: THREE.Mesh
  hull: THREE.Mesh
  /** Distance from the middle of each instance, ascending. */
  reach: Float32Array
}

const ringOf = (i: number) => Math.max(Math.abs((i % SIZE) + 0.5 - SIZE / 2), Math.abs(Math.floor(i / SIZE) + 0.5 - SIZE / 2))

interface Anim { from: number; t: number; punch: number }

export class Terrain {
  readonly group = new THREE.Group()
  readonly kind = new Uint8Array(SIZE * SIZE)
  readonly hp = new Uint8Array(SIZE * SIZE)
  /** What is drawn now; 0 = pit floor. */
  readonly height = new Float32Array(SIZE * SIZE)
  readonly seeds = new Float32Array(SIZE * SIZE)
  private batches = new Map<number, Batch>()
  private slot = new Int16Array(SIZE * SIZE)
  private born = new Uint8Array(SIZE * SIZE)
  private radius: number = SIZE
  private anims = new Map<number, Anim>()
  private geos = new Map<string, THREE.BufferGeometry>()
  private biome: BiomeId = 'doico'

  constructor(private shared: Shared) {
    for (let i = 0; i < this.seeds.length; i++) this.seeds[i] = ((Math.imul(i + 11, 2654435761) >>> 0) / 4294967296 + i * 0.137) % 1
  }

  static full(kind: number, hp: number): number {
    return kind === FLOOR ? 0 : GROUND[kind].h * (hp / LAYERS[kind])
  }

  /** Rebuild from the engine's world. */
  load(world: World, biome: BiomeId = this.biome): void {
    this.clear()
    this.biome = biome
    this.kind.set(world.kind)
    this.hp.set(world.hp)
    this.born.set(world.kind)
    const lists = new Map<number, number[]>()
    for (let i = 0; i < this.kind.length; i++) {
      this.height[i] = Terrain.full(this.kind[i], this.hp[i])
      if (this.kind[i] === FLOOR) continue
      const l = lists.get(this.kind[i])
      if (l) l.push(i)
      else lists.set(this.kind[i], [i])
    }
    for (const [kind, cells] of lists) this.batches.set(kind, this.batch(kind, cells))
    this.writeHeights()
  }

  private batch(kind: number, cells: number[]): Batch {
    let src = this.geos.get(this.biome + kind)
    if (!src) this.geos.set(this.biome + kind, (src = columnGeometry(kind, this.biome)))
    cells.sort((a, b) => ringOf(a) - ringOf(b))
    const reach = Float32Array.from(cells, ringOf)
    const geo = new THREE.InstancedBufferGeometry()
    for (const [name, attr] of Object.entries(src.attributes)) geo.setAttribute(name, attr)
    geo.instanceCount = cells.length
    const cell = new Float32Array(cells.length * 3)
    const state = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 4), 4)
    state.setUsage(THREE.DynamicDrawUsage)
    cells.forEach((i, k) => {
      cell.set([(i % SIZE) + 0.5 - SIZE / 2, Math.floor(i / SIZE) + 0.5 - SIZE / 2, this.seeds[i]], k * 3)
      state.setXYZW(k, this.height[i], this.hp[i], 0, 0)
      this.slot[i] = k
    })
    geo.setAttribute('iCell', new THREE.InstancedBufferAttribute(cell, 3))
    geo.setAttribute('iState', state)
    const g = { ...GROUND[kind], ...LOOKS[this.biome].ground[kind] }
    const strata = Array.from({ length: 8 }, (_, k) => new THREE.Vector3(...rgb(g.layers[Math.min(k, g.layers.length - 1)])))
    const uniforms = { ...this.shared, uCap: { value: new THREE.Vector3(...rgb(g.cap)) }, uStrata: { value: strata }, uLayers: { value: LAYERS[kind] }, uH: { value: g.h } }
    const solid = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: HEAD, fragmentShader: FRAG }))
    const hull = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: HEAD, fragmentShader: FRAG_HULL, defines: { HULL: 1 }, side: THREE.BackSide }))
    for (const m of [solid, hull]) {
      m.frustumCulled = false
      this.group.add(m)
    }
    const batch = { state, solid, hull, reach }
    this.clip(batch)
    return batch
  }

  /** Draw only the cells within `radius` (Chebyshev) of the middle: the world is far bigger than any screen. */
  reveal(radius: number): void {
    const r = Math.ceil(radius)
    if (r === this.radius) return
    this.radius = r
    for (const b of this.batches.values()) this.clip(b)
  }

  private clip(b: Batch): void {
    let lo = 0
    let hi = b.reach.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (b.reach[mid] <= this.radius) lo = mid + 1
      else hi = mid
    }
    ;(b.solid.geometry as THREE.InstancedBufferGeometry).instanceCount = lo
  }

  private write(i: number, flash: number, squash: number): void {
    const b = this.batches.get(this.born[i])
    if (!b) return
    b.state.setXYZW(this.slot[i], this.height[i], this.hp[i], flash, squash)
    b.state.needsUpdate = true
  }

  /** A blast reached this cell: `peeled` layers fly off; a broken cell opens the pit at once. */
  hit(i: number, peeled: number, broke: boolean): void {
    if (this.kind[i] === FLOOR) return
    const from = this.height[i]
    this.hp[i] = Math.max(0, this.hp[i] - peeled)
    if (broke) this.hp[i] = 0
    if (!this.hp[i]) {
      this.kind[i] = FLOOR
      this.height[i] = 0
      this.anims.delete(i)
      this.write(i, 0, 0)
    } else {
      this.anims.set(i, { from, t: 0, punch: 1 })
    }
    this.writeHeights()
  }

  /** The black hole tugs at a cell before it goes. */
  tug(i: number, amount: number): void {
    if (this.kind[i] !== FLOOR) this.write(i, amount * 0.25, -amount * 0.3)
  }

  step(dt: number): boolean {
    for (const [i, a] of this.anims) {
      a.t += dt
      const k = Math.min(1, a.t / 0.32)
      const to = Terrain.full(this.kind[i], this.hp[i])
      // drops past its new height, then settles
      const e = 1 - Math.exp(-7 * k) * Math.cos(k * 9)
      this.height[i] = Math.max(0.02, a.from + (to - a.from) * e)
      if (k === 1) {
        this.height[i] = to
        this.anims.delete(i)
      }
      this.write(i, Math.max(0, 1 - a.t / 0.09), Math.sin(k * Math.PI) * 0.05 * a.punch)
      if (k === 1) this.writeHeights()
    }
    return this.anims.size > 0
  }

  private tileTop = new Uint8Array(SIZE * SIZE)

  /** After a reload: the tiles that still stand. */
  tiles(ink: ArrayLike<number>): void {
    for (let i = 0; i < this.tileTop.length; i++) this.tileTop[i] = ink[i] ? 1 : 0
    this.writeHeights()
  }

  /** Placed tiles throw shadows too. */
  setTile(i: number, on: boolean): void {
    this.tileTop[i] = on ? 1 : 0
    this.writeHeights()
  }

  private writeHeights(): void {
    const tex = this.shared.uHeights.value
    const d = tex.image.data as Uint8Array
    for (let i = 0; i < this.kind.length; i++) d[i * 4] = Math.round(Math.min(2, Math.max(Terrain.full(this.kind[i], this.hp[i]), this.tileTop[i] ? 0.4 : 0)) * 127.5)
    tex.needsUpdate = true
  }

  /** Ground height under a world point, for things that bounce. */
  groundAt(x: number, z: number): number {
    const cx = Math.floor(x + SIZE / 2)
    const cz = Math.floor(z + SIZE / 2)
    if (cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE) return -9
    return this.height[cz * SIZE + cx]
  }

  set outlines(on: boolean) {
    for (const b of this.batches.values()) b.hull.visible = on
  }

  private clear(): void {
    for (const b of this.batches.values()) {
      for (const m of [b.solid, b.hull]) {
        this.group.remove(m)
        ;(m.material as THREE.Material).dispose()
      }
      b.solid.geometry.dispose()
    }
    this.batches.clear()
    this.anims.clear()
    this.tileTop.fill(0)
  }

  dispose(): void {
    this.clear()
    for (const g of this.geos.values()) g.dispose()
  }
}
