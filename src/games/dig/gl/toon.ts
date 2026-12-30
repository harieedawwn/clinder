// The one shading model of the game: three hard bands, cool shadows, a rim, crisp cast shadows read from a height map,
// and light thrown by blasts. Colours are plain sRGB in and out (three's colour management is off for this canvas).
import * as THREE from 'three'
import { WORLD } from '../../../core/dig/config'

export const SIZE = WORLD
export const SUN = new THREE.Vector3(-0.5, 0.78, -0.37).normalize()

const dataTex = () => {
  const t = new THREE.DataTexture(new Uint8Array(SIZE * SIZE * 4), SIZE, SIZE, THREE.RGBAFormat)
  t.magFilter = t.minFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
}

/** Uniforms shared by every material, by reference. */
export const makeShared = () => ({
  uSun: { value: SUN },
  uShade: { value: new THREE.Vector3(0.64, 0.6, 0.84) },
  uWarm: { value: new THREE.Vector3(0.07, 0.05, 0.01) },
  uGain: { value: 1 },
  /** r: height / 2 of what stands on the cell. */
  uHeights: { value: dataTex() },
  /** r: mark kind (0 none, 1 ghost, 2 line, 3 blast damage, 4 blast clears), as value / 8. */
  uMarks: { value: dataTex() },
  uMarkCol: { value: new THREE.Vector3(1, 1, 1) },
  uCast: { value: 1 },
  /** x, z, radius, strength of the light a blast throws. */
  uBlast: { value: new THREE.Vector4(0, 0, 1, 0) },
  uBlastCol: { value: new THREE.Vector3(1, 0.7, 0.3) },
  uDim: { value: 0 },
  uLine: { value: 0.02 },
  /** Relief: 1 while playing; the crater view stands taller. */
  uTall: { value: 1 },
  /** The lit stage: centre x, z and half sizes of the pit. */
  uPit: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** How strongly the world sinks into the dark away from the pit. */
  uFall: { value: 1 },
  /** What that dark is: each mine's night. */
  uFar: { value: new THREE.Vector3(0.36, 0.37, 0.66) },
})
export type Shared = ReturnType<typeof makeShared>

export const LIGHT = /* glsl */ `
uniform vec3 uSun, uShade, uWarm, uBlastCol, uMarkCol;
uniform float uGain, uCast, uDim, uTall;
uniform vec4 uBlast, uPit;
uniform float uFall;
uniform vec3 uFar;
uniform sampler2D uHeights, uMarks;
const float N = ${SIZE}.0;
float heightAt(vec2 c) {
  if (c.x < 0. || c.y < 0. || c.x >= N || c.y >= N) return -9.;
  return texture2D(uHeights, (c + .5) / N).r * 2. * uTall;
}
float markAt(vec2 c) {
  if (c.x < 0. || c.y < 0. || c.x >= N || c.y >= N) return 0.;
  return floor(texture2D(uMarks, (c + .5) / N).r * 31.875 + .5);
}
// Exact shadow test on the height map: nothing is taller than the sun ray needs to leave the diagonal neighbour.
float sunlit(vec3 p) {
  if (uCast < .5) return 1.;
  vec2 g = p.xz + N * .5;
  vec2 c = floor(g);
  vec2 l = uSun.xz / uSun.y;
  vec2 s = sign(l);
  vec2 t = (c + max(s, 0.) - g) / l;
  float a = min(t.x, t.y), b = max(t.x, t.y);
  vec2 first = t.x < t.y ? vec2(s.x, 0.) : vec2(0., s.y);
  if (heightAt(c + first) > p.y + a + .03) return 0.;
  if (heightAt(c + s) > p.y + b + .03) return 0.;
  return 1.;
}
vec3 toon(vec3 base, vec3 n, vec3 p, vec3 v, vec2 mat) {
  float d = dot(n, uSun);
  float lit = sunlit(p);
  float mid = smoothstep(-.02, .1, d) * lit;
  float top = smoothstep(.66, .78, d) * lit;
  // shaded side: cool, richer in colour, with a little light coming back up from the ground
  float grey = dot(base, vec3(.33));
  vec3 cool = max(mix(vec3(grey), base, 1.25), 0.) * uShade * (1. + .16 * max(n.z, 0.) + .1 * n.y);
  vec3 col = mix(cool, base, mid);
  col = mix(col, col * 1.12 + uWarm * (grey * 1.7), top);
  // the rounded edge that faces the sun catches a clean line of light
  col = mix(col, col * .5 + vec3(.56, .53, .46), smoothstep(.915, .955, d) * lit * .72);
  // gloss: one hard window of light
  float sp = dot(n, normalize(uSun + v));
  col = mix(col, vec3(1.), smoothstep(.965, .975, sp) * mat.x * mix(.35, 1., lit));
  // rim: the sky catching upper edges
  float rim = smoothstep(.62, .7, 1. - max(dot(n, v), 0.)) * smoothstep(.1, .5, n.y);
  col += rim * .07 * vec3(.8, .9, 1.);
  col *= uGain;
  // stage light: warm at the pit, sinking into blue night further out
  if (uCast > .5) {
    vec2 q = max(abs(p.xz - uPit.xy) - uPit.zw, 0.);
    float far = smoothstep(.5, 7., length(q)) * uFall;
    col *= mix(vec3(1.05, 1.01, .95), uFar, far);
  }
  col = mix(col, col * vec3(.34, .3, .52), uDim);
  if (uBlast.w > 0.) {
    vec2 to = uBlast.xy - p.xz;
    float r = length(to) / uBlast.z;
    float face = step(-.15, dot(n, normalize(vec3(to.x, 1.1, to.y))));
    float k = (step(r, .42) * .55 + step(r, .72) * .27 + step(r, 1.) * .18) * face * uBlast.w;
    col = mix(col, (col * .55 + .45) * uBlastCol * 1.12, k);
  }
  return mix(col, base, mat.y);
}
`

/** An outline drawn inside the shape, where the surface turns away from the eye: no second mesh to push through the phone. */
export const EDGE = /* glsl */ `
float edgeLine(vec3 h, vec3 v) {
  float d = dot(h, v);
  float t = mix(.24, .45, smoothstep(0., .4, h.y));
  float w = clamp(fwidth(d) * .7, .004, .12);
  return 1. - smoothstep(t - w, t + w, d);
}
`

/** Any solid object: vertex colours × instance colour. `mat` = (gloss, glow). */
const VERT = /* glsl */ `
attribute vec3 color;
attribute vec3 aHull;
attribute vec2 aMat;
uniform float uLine;
varying vec3 vC, vN, vP;
varying vec2 vMat;
#ifdef EDGES
varying vec3 vH;
#endif
void main() {
  vec3 p = position;
  vec3 n = normal;
  vC = color; vMat = aMat;
#ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
#endif
  mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(p, 1.);
#ifdef HULL
  w.xyz += normalize(mat3(m) * aHull) * uLine * (1. - aMat.y);
#endif
#ifdef EDGES
  vH = mat3(m) * aHull;
#endif
  vN = mat3(m) * n;
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const FRAG = /* glsl */ `
varying vec3 vC, vN, vP;
varying vec2 vMat;
uniform vec3 uFlash;
${LIGHT}
#ifdef EDGES
varying vec3 vH;
${EDGE}
#endif
void main() {
  vec3 v = normalize(cameraPosition - vP);
  vec3 c = mix(toon(vC, normalize(vN), vP, v, vMat), vec3(1.), uFlash.x);
#ifdef EDGES
  c = mix(c, vC * vec3(.40, .33, .46) * uGain * (1. - .5 * uDim), edgeLine(normalize(vH), v) * (1. - vMat.y));
#endif
  gl_FragColor = vec4(c, 1.);
}`

const FRAG_HULL = /* glsl */ `
varying vec3 vC;
uniform float uGain, uDim;
void main() { gl_FragColor = vec4(vC * vec3(.40, .33, .46) * uGain * (1. - .5 * uDim), 1.); }`

/** `edges`: outlines inside the shape, for the things there are hundreds of. */
export function toonMaterial(shared: Shared, edges = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ defines: edges ? { EDGES: 1 } : {}, uniforms: { ...shared, uFlash: { value: new THREE.Vector3() } }, vertexShader: VERT, fragmentShader: FRAG })
}

export function hullMaterial(shared: Shared): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: shared, vertexShader: VERT, fragmentShader: FRAG_HULL, defines: { HULL: 1 }, side: THREE.BackSide })
}
