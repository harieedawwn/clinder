// Behind the loading screen: one of every effect is played and drawn, so no shader or shape is built during the first
// blast. Returns how long one such frame takes (ms), which says where this device starts on the quality ladder.
import type { Stage } from './stage'

const WHITE = [1, 1, 1]

export function rehearse(s: Stage): number {
  const { x, z } = s.rig.pit
  const gl = s.context
  const px = new Uint8Array(4)
  const frame = (): number => {
    const from = performance.now()
    s.play(1 / 60)
    // reading a pixel back waits for the GPU to finish
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    return performance.now() - from
  }
  s.finds.warm()
  const mini = s.bombs.make('phao', 0)
  for (const kind of ['ring', 'star', 'glow'] as const) s.flat.spawn(kind, x, 0.5, z, 4, 9, '#ffffff', '#ffffff')
  for (let k = 0; k < 90; k++) s.smoke.puff(x, 0.5, z, { size: 1, life: 9, palette: 'nuke', vx: Math.cos(k) * 9, vz: Math.sin(k) * 9, vy: 2 })
  s.debris.burst(x, 0.5, z, 240, WHITE, 4, x, z)
  s.sparks.burst(x, 0.5, z, 60, 9)
  for (let k = 0; k < 6; k++) s.coins.pop(x, 0.4, z, 0)
  s.held.begin()
  s.held.add(x, 1, z, 1, WHITE)
  s.held.end()
  s.flare(x, z, 4, WHITE, 9)
  s.post.ripple(0.5, 0.5, 0.01, 1)
  s.post.flash(0.03)
  for (let k = 0; k < 16; k++) s.play(1 / 60, false)
  frame()
  const times: number[] = []
  for (let sum = 0; times.length < 8 && sum < 400;) {
    times.push(frame())
    sum += times[times.length - 1]
  }
  mini.dispose()
  s.held.begin()
  s.held.end()
  s.settle()
  return times.sort((a, b) => a - b)[times.length >> 1]
}
