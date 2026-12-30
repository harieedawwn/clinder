// Full-screen steps: the white frame of a blast, and (big tiers, good devices) a ripple running through the picture.
import * as THREE from 'three'

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }'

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
    uniforms: { uT: { value: null }, uC: { value: new THREE.Vector2() }, uK: { value: 0 }, uS: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: VERT, transparent: true, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    fragmentShader: /* glsl */ `
      varying vec2 vU; uniform sampler2D uT; uniform vec2 uC; uniform float uK, uS, uAspect;
      void main() {
        vec2 d = (vU - uC) * vec2(uAspect, 1.);
        float r = length(d);
        float w = (r - uK * 1.1) * 9.;
        float push = exp(-w * w) * uS * (1. - uK) * .055;
        gl_FragColor = texture2D(uT, vU - normalize(d + 1e-5) * vec2(1. / uAspect, 1.) * push);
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

  draw(r: THREE.WebGLRenderer, scene: () => void, allowRipple: boolean): void {
    if (this.rippleT < 1 && this.rippleS > 0 && allowRipple) {
      const size = r.getDrawingBufferSize(new THREE.Vector2())
      if (!this.rt || this.rt.width !== size.x || this.rt.height !== size.y) {
        this.rt?.dispose()
        this.rt = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4 })
      }
      r.setRenderTarget(this.rt)
      r.clear()
      scene()
      r.setRenderTarget(null)
      this.warp.uniforms.uT.value = this.rt.texture
      this.warp.uniforms.uK.value = this.rippleT
      this.warp.uniforms.uS.value = this.rippleS
      this.quad.material = this.warp
      r.render(this.scene, this.cam)
    } else scene()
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
