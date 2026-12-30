// The look of the ground: strata, enamel light, cracks, marks and the lines between blocks.
import { EDGE, LIGHT } from './toon'

export const HEAD = /* glsl */ `
attribute vec3 color, aHull, aTag;
attribute vec2 aMat;
attribute vec3 iCell;   // x, z, seed
attribute vec4 iState;  // height, layers left, flash, squash
uniform float uLayers, uTall;
varying vec3 vC, vN, vP, vH;
varying vec2 vMat;
varying float vY;
varying vec4 vS;        // layers left, flash, seed, detail?
vec3 spin(vec3 p, float q) {
  return q < .5 ? p : q < 1.5 ? vec3(p.z, p.y, -p.x) : q < 2.5 ? vec3(-p.x, p.y, -p.z) : vec3(-p.z, p.y, p.x);
}
void main() {
  float q = floor(iCell.z * 4.);
  bool detail = aTag.x > .5;
  float show = iState.x <= 0. ? 0. : 1.;
  if (detail && aTag.x < 1.5 && iState.y < uLayers - .5) show = 0.;
  vec3 p = spin(position, q);
  p.xz *= 1. + iState.w;
  p.y = aTag.z * iState.x * uTall + p.y;
  vY = p.y / uTall;
  p.xz += iCell.xy;
  vC = color; vMat = aMat;
  vN = spin(normal, q);
  vH = spin(aHull, q);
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
  vec3 c = uStrata[int(k + .5)];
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

export const FRAG = /* glsl */ `
varying vec3 vC, vN, vP, vH;
varying vec2 vMat;
varying vec4 vS;
varying float vY;
uniform float uLine;
${LIGHT}
${EDGE}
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
  c = mix(c, vec3(1., .96, .86), vS.y);
  float line = edgeLine(normalize(vH), v) * (vS.w < .5 ? 1. : 1. - vMat.y);
  // and where a wall stands on the floor
  if (vS.w < .5 && n.y < .4) line = max(line, 1. - smoothstep(uLine * .8, uLine * 1.2, vY));
  gl_FragColor = vec4(mix(c, base * vec3(.42, .35, .48) * uGain * (1. - .5 * uDim), line), 1.);
}`
