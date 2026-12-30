// Smoke and fire fill the screen with big, soft-coloured shapes, so they are painted small and laid back over the world
// with their depth: rocks, chunks and coins still pass in front of and behind them.
import * as THREE from 'three'

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const FRAG = /* glsl */ `
varying vec2 vU;
uniform sampler2D uC;
uniform highp sampler2D uD;
uniform vec2 uSize;
void main() {
  vec4 c = texture2D(uC, vU);
  // the edge of a cloud is redrawn sharp at full resolution
  float a = smoothstep(.3, .7, c.a);
  if (a < .01) discard;
  ivec2 at = ivec2(floor(vU * uSize - .5)), top = ivec2(uSize) - 1;
  float d = 1.;
  for (int k = 0; k < 4; k++) d = min(d, texelFetch(uD, clamp(at + ivec2(k & 1, k >> 1), ivec2(0), top), 0).r);
  gl_FragDepth = d;
  gl_FragColor = vec4(c.rgb / c.a * a, a);
}`

export class Soft {
  readonly scene = new THREE.Scene()
  /** Lives in the main scene, after everything solid. */
  readonly quad: THREE.Mesh
  private mat = new THREE.ShaderMaterial({
    uniforms: { uC: { value: null }, uD: { value: null }, uSize: { value: new THREE.Vector2(1, 1) } },
    vertexShader: VERT, fragmentShader: FRAG, premultipliedAlpha: true, blending: THREE.NormalBlending, transparent: true,
  })
  private rt = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1), generateMipmaps: false, samples: 4 })

  constructor(what: THREE.Object3D) {
    this.scene.add(what)
    this.scene.matrixWorldAutoUpdate = false
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)
    this.quad.frustumCulled = false
    this.quad.matrixAutoUpdate = false
    this.quad.renderOrder = 1
    this.quad.visible = false
    this.mat.uniforms.uC.value = this.rt.texture
    this.mat.uniforms.uD.value = this.rt.depthTexture
  }

  resize(w: number, h: number): void {
    w = Math.max(1, Math.round(w))
    h = Math.max(1, Math.round(h))
    if (this.rt.width === w && this.rt.height === h) return
    this.rt.setSize(w, h)
    ;(this.mat.uniforms.uSize.value as THREE.Vector2).set(w, h)
  }

  /** Paint the small picture; call before the world is drawn. */
  paint(r: THREE.WebGLRenderer, cam: THREE.Camera, on: boolean): void {
    this.quad.visible = on
    if (!on) return
    r.setRenderTarget(this.rt)
    r.clear()
    r.render(this.scene, cam)
    r.setRenderTarget(null)
  }

  dispose(): void {
    this.rt.depthTexture?.dispose()
    this.rt.dispose()
    this.mat.dispose()
    this.quad.geometry.dispose()
  }
}
