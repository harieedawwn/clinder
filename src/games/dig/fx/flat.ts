// Flat light shapes: shockwave rings on the ground, the star of the first frames, the glow around a core.
import * as THREE from 'three'
import { rgb } from '../gl/geo'

const RING = /* glsl */ `
varying vec2 vU;
uniform vec3 uA, uB;
uniform float uK, uW;
void main() {
  float r = length(vU);
  float a = atan(vU.y, vU.x);
  float edge = uK + .005 * sin(a * 9.) + .003 * sin(a * 23. + 1.);
  float w = uW * (1. - uK) + .012;
  if (r > edge || r < edge - w) discard;
  vec3 c = r > edge - w * .45 ? uA : uB;
  gl_FragColor = vec4(c, (r > edge - w * .45 ? .95 : .55) * smoothstep(1., .8, uK));
}`

const STAR = /* glsl */ `
varying vec2 vU;
uniform vec3 uA, uB;
uniform float uK, uW;
void main() {
  float r = length(vU);
  float a = atan(vU.y, vU.x) + uW;
  float spikes = max(pow(abs(cos(a * 4.)), 9.), .62 * pow(abs(cos(a * 5.5 + 1.)), 14.));
  float lim = mix(.30, .98, spikes) * smoothstep(0., .25, uK) * (1. - smoothstep(.55, 1., uK));
  if (r > lim) discard;
  gl_FragColor = vec4(r < lim * .62 ? vec3(1.) : r < lim * .84 ? uA : uB, 1.);
}`

const GLOW = /* glsl */ `
varying vec2 vU;
uniform vec3 uA, uB;
uniform float uK, uW;
void main() {
  float r = length(vU);
  float s = step(r, .38) * .34 + step(r, .62) * .22 + step(r, .84) * .14;
  gl_FragColor = vec4(mix(uB, uA, step(r, .5)), s * uW * (1. - uK));
}`

const VERT = 'varying vec2 vU; void main() { vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
const FRAGS = { ring: RING, star: STAR, glow: GLOW }
type Kind = keyof typeof FRAGS

interface Shape { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; kind: Kind; t: number; life: number; size: number; hold: boolean }

export class Flat {
  readonly group = new THREE.Group()
  private pool: Shape[] = []
  private geo = new THREE.PlaneGeometry(2, 2)

  spawn(kind: Kind, x: number, y: number, z: number, size: number, life: number, a: string, b: string, w = 0.3): Shape {
    let s = this.pool.find((p) => p.kind === kind && p.t >= p.life)
    if (!s) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uK: { value: 0 }, uW: { value: 0 } },
        vertexShader: VERT, fragmentShader: FRAGS[kind], transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
        blending: kind === 'glow' ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
      const mesh = new THREE.Mesh(this.geo, mat)
      mesh.renderOrder = kind === 'ring' ? 2 : kind === 'glow' ? 4 : 5
      if (kind === 'ring') mesh.rotation.x = -Math.PI / 2
      this.group.add(mesh)
      s = { mesh, mat, kind, t: 0, life, size, hold: false }
      this.pool.push(s)
    }
    const u = s.mat.uniforms
    ;(u.uA.value as THREE.Vector3).fromArray(rgb(a))
    ;(u.uB.value as THREE.Vector3).fromArray(rgb(b))
    u.uW.value = kind === 'star' ? Math.random() * 6 : w
    u.uK.value = 0
    s.mesh.position.set(x, y, z)
    s.mesh.scale.setScalar(size)
    Object.assign(s, { t: 0, life, size, hold: false })
    s.mesh.visible = true
    return s
  }

  step(dt: number, facing: THREE.Quaternion): boolean {
    let on = false
    for (const s of this.pool) {
      if (s.t >= s.life) continue
      s.t += dt
      on = true
      const k = Math.min(1, s.t / s.life)
      s.mat.uniforms.uK.value = s.kind === 'ring' ? 1 - (1 - k) ** 3 : s.hold ? 0 : k
      if (s.kind !== 'ring') s.mesh.quaternion.copy(facing)
      if (s.t >= s.life) s.mesh.visible = false
    }
    return on
  }

  clear(): void {
    for (const s of this.pool) {
      s.t = s.life
      s.mesh.visible = false
    }
  }

  dispose(): void {
    this.geo.dispose()
    for (const s of this.pool) s.mat.dispose()
  }
}
