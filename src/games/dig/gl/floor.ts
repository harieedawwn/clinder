// The pit floor (slots, ghost, line and blast marks) and the slice of bedrock the world stands on.
import * as THREE from 'three'
import { rgb } from './geo'
import { LOOKS, type Look } from './palette'
import { LIGHT, SIZE, type Shared } from './toon'

export const MARK = { none: 0, ghost: 1, line: 2, damage: 3, clear: 4 } as const

const VERT = /* glsl */ `
varying vec3 vP, vN;
void main() {
  vP = (modelMatrix * vec4(position, 1.)).xyz;
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`

const FLOOR_FRAG = /* glsl */ `
varying vec3 vP, vN;
uniform vec3 uBase, uSlot, uEdge, uGhost;
${LIGHT}
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 g = vP.xz + N * .5;
  vec2 cell = floor(g), f = fract(g);
  float px = fwidth(g.x) * 1.2;
  float d = rbox(f - .5, vec2(.445), .12);
  float odd = mod(cell.x + cell.y, 2.);
  float grain = fract(sin(dot(cell, vec2(12.99, 78.23))) * 437.6);
  vec3 slot = uSlot * (.98 + .04 * odd + .07 * grain);
  vec3 c = mix(slot, uBase, smoothstep(-px, px, d));
  // pressed-in look: a dark lip on the sunny side of each slot
  float lip = rbox(f - .5 - vec2(.03, -.02), vec2(.445), .12);
  c = mix(c, uEdge, smoothstep(-px, px, lip) * (1. - smoothstep(-px, px, d)));
  vec3 v = normalize(cameraPosition - vP);
  c = toon(c, vec3(0., 1., 0.), vP, v, vec2(0.));
  float m = markAt(cell);
  if (m > .5) {
    float in1 = 1. - smoothstep(-px, px, d);
    if (m < 1.5) c = mix(c, uGhost, in1 * .72);
    else if (m < 2.5) c = mix(c, mix(uGhost, vec3(1.), .45), in1 * .55);
    else {
      float w = .075;
      bool edge = (f.x < w && markAt(cell + vec2(-1., 0.)) < 2.5) || (f.x > 1. - w && markAt(cell + vec2(1., 0.)) < 2.5)
               || (f.y < w && markAt(cell + vec2(0., -1.)) < 2.5) || (f.y > 1. - w && markAt(cell + vec2(0., 1.)) < 2.5);
      c = mix(c, uMarkCol, .34);
      if (edge) c = mix(uMarkCol, vec3(1.), .55);
    }
  }
  gl_FragColor = vec4(c, 1.);
}`

const ROCK_FRAG = /* glsl */ `
varying vec3 vP, vN;
uniform vec3 uBands[4];
${LIGHT}
void main() {
  float a = vP.x + vP.z;
  float y = vP.y + sin(a * 1.1) * .07 + sin(a * 2.7 + 2.) * .035;
  vec3 c = y > -.28 ? uBands[3] : y > -.72 ? uBands[2] : y > -1.2 ? uBands[1] : uBands[0];
  gl_FragColor = vec4(toon(c, normalize(vN), vP, normalize(cameraPosition - vP), vec2(0.)), 1.);
}`

const SHADOW_FRAG = /* glsl */ `
varying vec3 vP;
uniform float uGround;
void main() {
  vec2 q = abs(vP.xz - vec2(.9, -.2)) - ${(SIZE / 2 - 0.6).toFixed(1)};
  float d = length(max(q, 0.));
  gl_FragColor = vec4(.10, .07, .16, uGround * (1. - smoothstep(0., 2.6, d)));
}`

const vec = (hex: string) => ({ value: new THREE.Vector3(...rgb(hex)) })

export class Floor {
  readonly group = new THREE.Group()
  /** Colour of the ghost and of the runs it would clear. */
  readonly ghost = { value: new THREE.Vector3(1, 1, 1) }
  readonly ground = { value: 0.2 }

  private colours = { uBase: vec(LOOKS.doico.floor.base), uSlot: vec(LOOKS.doico.floor.slot), uEdge: vec(LOOKS.doico.floor.line) }
  private bands = { value: LOOKS.doico.bedrock.map((h) => new THREE.Vector3(...rgb(h))) }

  setLook(look: Look): void {
    this.colours.uBase.value.set(...rgb(look.floor.base))
    this.colours.uSlot.value.set(...rgb(look.floor.slot))
    this.colours.uEdge.value.set(...rgb(look.floor.line))
    this.bands.value.forEach((v, k) => v.set(...rgb(look.bedrock[k])))
  }

  constructor(private shared: Shared) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({ uniforms: { ...shared, ...this.colours, uGhost: this.ghost }, vertexShader: VERT, fragmentShader: FLOOR_FRAG }),
    )
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(SIZE, 1.7, SIZE).translate(0, -0.856, 0),
      new THREE.ShaderMaterial({ uniforms: { ...shared, uBands: this.bands }, vertexShader: VERT, fragmentShader: ROCK_FRAG }),
    )
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE + 16, SIZE + 16).rotateX(-Math.PI / 2).translate(0, -1.72, 0),
      new THREE.ShaderMaterial({ uniforms: { uGround: this.ground }, vertexShader: VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false }),
    )
    shade.renderOrder = -1
    // painted after the columns, which hide most of them
    floor.renderOrder = slab.renderOrder = 0.5
    for (const m of [floor, slab, shade]) m.matrixAutoUpdate = false
    this.group.add(floor, slab, shade)
  }

  /** Replace all marks. */
  mark(sets: [cells: Iterable<number>, kind: number][]): void {
    const tex = this.shared.uMarks.value
    const d = tex.image.data as Uint8Array
    d.fill(0)
    for (const [cells, kind] of sets) for (const i of cells) d[i * 4] = Math.round((kind / 31.875) * 255)
    tex.needsUpdate = true
  }

  dispose(): void {
    for (const m of this.group.children as THREE.Mesh[]) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
  }
}
