// Full-screen steps, each skipped when it has nothing to do: smoothing on screens with big pixels, the ripple of the
// biggest blasts, and the white frame.
import * as THREE from 'three'

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }'

/** multi: hardware samples; fast: one cheap pass over the finished picture; none: the pixels are small enough. */
export type Smoothing = 'multi' | 'fast' | 'none'

const SIZE = new THREE.Vector2()

export class Post {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private scene = new THREE.Scene()
  private cam = new THREE.Camera()
  private rt: THREE.WebGLRenderTarget | null = null
  private white = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 } }, vertexShader: VERT, transparent: true, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform float uA; void main() { gl_FragColor = vec4(1., .985, .94, uA); }',
  })
  private warp = new THREE.ShaderMaterial({
    uniforms: { uT: { value: null }, uC: { value: new THREE.Vector2() }, uK: { value: 0 }, uS: { value: 0 }, uAspect: { value: 1 }, uPx: { value: new THREE.Vector2() }, uFast: { value: 0 } },
    vertexShader: VERT, transparent: true, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    fragmentShader: /* glsl */ `
      varying vec2 vU; uniform sampler2D uT; uniform vec2 uC, uPx; uniform float uK, uS, uAspect, uFast;
      const vec3 L = vec3(.3, .59, .11);
      // short FXAA: blend along the edge that four diagonal neighbours reveal
      vec4 smoothed(vec2 u) {
        vec4 m = texture2D(uT, u);
        float a = dot(texture2D(uT, u + uPx * vec2(-1., -1.)).rgb, L), b = dot(texture2D(uT, u + uPx * vec2(1., -1.)).rgb, L);
        float c = dot(texture2D(uT, u + uPx * vec2(-1., 1.)).rgb, L), d = dot(texture2D(uT, u + uPx).rgb, L), k = dot(m.rgb, L);
        float lo = min(k, min(min(a, b), min(c, d))), hi = max(k, max(max(a, b), max(c, d)));
        if (hi - lo < max(.05, hi * .125)) return m;
        vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * .03, .008)), -8., 8.) * uPx;
        vec4 near = .5 * (texture2D(uT, u - dir / 6.) + texture2D(uT, u + dir / 6.));
        vec4 wide = near * .5 + .25 * (texture2D(uT, u - dir * .5) + texture2D(uT, u + dir * .5));
        float w = dot(wide.rgb, L);
        return w < lo || w > hi ? near : wide;
      }
      void main() {
        vec2 d = (vU - uC) * vec2(uAspect, 1.);
        float r = length(d);
        float w = (r - uK * 1.1) * 9.;
        float push = exp(-w * w) * uS * (1. - uK) * .055;
        vec2 u = vU - normalize(d + 1e-5) * vec2(1. / uAspect, 1.) * push;
        gl_FragColor = uFast > .5 ? smoothed(u) : texture2D(uT, u);
      }`,
  })
  private flashA = 0
  private rippleT = 1
  private rippleS = 0

  constructor() {
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  flash(a: number): void {
    this.flashA = Math.max(this.flashA, a)
  }

  /** (x, y) in 0–1 from the bottom left. */
  ripple(x: number, y: number, strength: number, aspect: number): void {
    const u = this.warp.uniforms
    ;(u.uC.value as THREE.Vector2).set(x, y)
    u.uAspect.value = aspect
    this.rippleT = 0
    this.rippleS = strength
  }

  step(dt: number, real: number): boolean {
    this.rippleT = Math.min(1, this.rippleT + dt / 0.7)
    // one frame at full strength, then gone in a few
    this.flashA = this.flashA < 0.02 ? 0 : this.flashA * Math.exp(-real * 13)
    return this.rippleT < 1 || this.flashA > 0
  }

  clear(): void {
    this.rippleT = 1
    this.flashA = 0
  }

  draw(r: THREE.WebGLRenderer, world: () => void, smoothing: Smoothing, allowRipple: boolean): void {
    const ripple = this.rippleT < 1 && this.rippleS > 0 && allowRipple
    if (!ripple && smoothing === 'none') return world()
    const samples = smoothing === 'multi' ? 4 : 0
    r.getDrawingBufferSize(SIZE)
    if (!this.rt || this.rt.width !== SIZE.x || this.rt.height !== SIZE.y || this.rt.samples !== samples) {
      this.rt?.dispose()
      this.rt = new THREE.WebGLRenderTarget(SIZE.x, SIZE.y, { samples })
    }
    r.setRenderTarget(this.rt)
    r.clear()
    world()
    r.setRenderTarget(null)
    const u = this.warp.uniforms
    u.uT.value = this.rt.texture
    u.uK.value = this.rippleT
    u.uS.value = ripple ? this.rippleS : 0
    u.uFast.value = smoothing === 'fast' ? 1 : 0
    ;(u.uPx.value as THREE.Vector2).set(1 / SIZE.x, 1 / SIZE.y)
    this.quad.material = this.warp
    r.render(this.scene, this.cam)
  }

  drawFlash(r: THREE.WebGLRenderer): void {
    if (!this.flashA) return
    this.white.uniforms.uA.value = this.flashA
    this.quad.material = this.white
    r.render(this.scene, this.cam)
  }

  dispose(): void {
    this.rt?.dispose()
    this.white.dispose()
    this.warp.dispose()
    this.quad.geometry.dispose()
  }
}
