<script lang="ts">
  // A bomb slowly turning; drag to turn it by hand. Draws only while it is on screen.
  import type { BombId, Lv } from '../../core/dig/bombs'

  let { id, lv, still, draw }: {
    id: BombId
    lv: Lv
    still: boolean
    draw: (id: BombId, lv: Lv, px: number, yaw: number) => ImageData
  } = $props()

  const PX = 260
  let canvas: HTMLCanvasElement
  let yaw = 0.3
  let held: number | null = null

  const paint = () => canvas.getContext('2d')!.putImageData(draw(id, lv, PX, yaw), 0, 0)

  $effect(() => {
    let raf = 0
    let last = 0
    paint()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      // 30 frames a second is plenty for a slow turn
      if (now - last < 33) return
      const dt = Math.min(100, now - last) / 1000
      last = now
      if (held !== null || still) return
      yaw += dt * 0.7
      paint()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  })

  function move(e: PointerEvent) {
    if (held === null) return
    yaw += (e.clientX - held) * 0.012
    held = e.clientX
    paint()
  }
</script>

<canvas
  bind:this={canvas}
  width={PX}
  height={PX}
  aria-label="Hình quả bom đang xoay"
  onpointerdown={(e) => { held = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
  onpointermove={move}
  onpointerup={() => (held = null)}
  onpointercancel={() => (held = null)}
></canvas>

<style>
  canvas { width: 180px; height: 180px; justify-self: center; touch-action: none; cursor: grab; }
</style>
