// Geometry kit: painted parts merged into one buffer, with the extra attributes the toon shader reads.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Rgb = [number, number, number]
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb

export interface Look {
  gloss?: number
  glow?: number
  /** Faceted instead of smooth. */
  flat?: boolean
}

/** Colours a part. The geometry is consumed. */
export function part(geo: THREE.BufferGeometry, color: string | Rgb, look: Look = {}): THREE.BufferGeometry {
  let g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  if (look.flat) {
    g.deleteAttribute('normal')
    g.computeVertexNormals()
  }
  const n = g.attributes.position.count
  const c = typeof color === 'string' ? rgb(color) : color
  const col = new Float32Array(n * 3)
  const mat = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    col.set(c, i * 3)
    mat[i * 2] = look.gloss ?? 0
    mat[i * 2 + 1] = look.glow ?? 0
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('aMat', new THREE.BufferAttribute(mat, 2))
  return g
}

/** A corner's position to a thousandth, as one number (coordinates stay within ±60). */
const spotKey = (p: ArrayLike<number>, i: number): number =>
  ((Math.round(p[i * 3] * 1000) + 65536) * 131072 + Math.round(p[i * 3 + 1] * 1000) + 65536) * 131072 + Math.round(p[i * 3 + 2] * 1000) + 65536

/** Merges parts and adds the smooth normals the outline hull is pushed along, so facets do not tear it open. */
export function build(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts)
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const key = (i: number) => spotKey(pos.array, i)
  const sum = new Map<number, THREE.Vector3>()
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const k = key(i)
    v.fromBufferAttribute(nor, i)
    const s = sum.get(k)
    if (s) s.add(v)
    else sum.set(k, v.clone())
  }
  const hull = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    v.copy(sum.get(key(i))!)
    if (v.lengthSq() < 1e-6) v.fromBufferAttribute(nor, i)
    v.normalize().toArray(hull, i * 3)
  }
  g.setAttribute('aHull', new THREE.BufferAttribute(hull, 3))
  const out = weld(g)
  out.computeBoundingSphere()
  return out
}

/** Shares equal corners through an index: phones then shade a third of the vertices. */
export function weld(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const attrs = Object.entries(g.attributes) as [string, THREE.BufferAttribute][]
  const n = g.attributes.position.count
  const pos = g.attributes.position.array
  /** Newest kept corner at each spot; `older` chains the others there. */
  const spots = new Map<number, number>()
  const older: number[] = []
  const keep: number[] = []
  const index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n)
  const same = (i: number, j: number): boolean => {
    for (const [, a] of attrs) for (let k = 0; k < a.itemSize; k++) if (Math.abs(a.array[i * a.itemSize + k] - a.array[j * a.itemSize + k]) > 0.001) return false
    return true
  }
  for (let i = 0; i < n; i++) {
    const spot = spotKey(pos, i)
    let at = spots.get(spot) ?? -1
    while (at >= 0 && !same(i, keep[at])) at = older[at]
    if (at < 0) {
      at = keep.length
      older.push(spots.get(spot) ?? -1)
      spots.set(spot, at)
      keep.push(i)
    }
    index[i] = at
  }
  const out = new THREE.BufferGeometry()
  for (const [name, a] of attrs) {
    const data = new Float32Array(keep.length * a.itemSize)
    keep.forEach((i, k) => { for (let c = 0; c < a.itemSize; c++) data[k * a.itemSize + c] = a.array[i * a.itemSize + c] })
    out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize))
  }
  out.setIndex(new THREE.BufferAttribute(index, 1))
  g.dispose()
  return out
}

/** Drops the faces nobody can see: those that look down. The geometry is consumed. */
export function bottomless(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo
  const keep: number[] = []
  const nor = g.attributes.normal
  for (let i = 0; i < nor.count; i += 3) if (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2) > -0.9) keep.push(i, i + 1, i + 2)
  const out = new THREE.BufferGeometry()
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const data = new Float32Array(keep.length * a.itemSize)
    keep.forEach((i, k) => { for (let c = 0; c < a.itemSize; c++) data[k * a.itemSize + c] = a.array[i * a.itemSize + c] })
    out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize))
  }
  return out
}

export const box = (w: number, h: number, d: number, r = 0.08, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r)
export const ball = (r: number, detail = 2) => new THREE.IcosahedronGeometry(r, detail)
export const tube = (top: number, bottom: number, h: number, seg = 20) => new THREE.CylinderGeometry(top, bottom, h, seg)
export const ring = (r: number, t: number, seg = 28) => new THREE.TorusGeometry(r, t, 8, seg)
/** Turned shape from [radius, height] points, bottom to top. */
export const lathe = (points: [number, number][], seg = 24) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg)

/** Small deterministic noise, so every load builds the same rocks. */
export function rand(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296
  }
}

/** A lumpy stone: an icosahedron whose corners moved. */
export function rock(r: number, seed: number, detail = 0, rough = 0.28): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail)
  const rnd = rand(seed)
  const pos = g.attributes.position
  const moved = new Map<string, number>()
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`
    if (!moved.has(k)) moved.set(k, 1 - rough + rnd() * rough * 2)
    const m = moved.get(k)!
    pos.setXYZ(i, pos.getX(i) * m, pos.getY(i) * m, pos.getZ(i) * m)
  }
  g.computeVertexNormals()
  return g
}

/** A pointed six-sided crystal standing on y = 0. */
export function crystal(r: number, h: number): THREE.BufferGeometry {
  return new THREE.LatheGeometry([new THREE.Vector2(r * 0.8, 0), new THREE.Vector2(r, h * 0.68), new THREE.Vector2(0.001, h)], 6)
}

/** Vertical bands of colour painted over a part (hazard stripes, fins): f(angle 0..1, y) picks the colour. */
export function repaint(g: THREE.BufferGeometry, f: (turn: number, y: number, x: number, z: number) => string | null): THREE.BufferGeometry {
  const pos = g.attributes.position
  const col = g.attributes.color
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3
    const c = f(Math.atan2(z, x) / (Math.PI * 2) + 0.5, y, x, z)
    if (c) for (let k = 0; k < 3; k++) (col.array as Float32Array).set(rgb(c), (i + k) * 3)
  }
  return g
}
