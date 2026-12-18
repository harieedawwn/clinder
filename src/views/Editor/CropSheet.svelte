<script lang="ts">
  // Crop frame over the full picture: drag the body or the four corners. Values are percent of the picture (x,y,w,h).
  import { cropText, type Crop } from '../../core/images'
  import Button from '../../ui/Button.svelte'
  import Sheet from '../../ui/Sheet.svelte'

  let {
    open = $bindable(false),
    url,
    crop,
    onsave,
  }: { open?: boolean; url: string; crop: Crop | null; onsave: (c: Crop | null) => void } = $props()

  let box = $state<HTMLDivElement>()
  let c = $state<Crop>({ x: 0, y: 0, w: 100, h: 100 })
  let drag: { mode: string; px: number; py: number; from: Crop } | null = null
  const MIN = 5

  $effect(() => {
    if (open) c = crop ? { ...crop } : { x: 5, y: 5, w: 90, h: 90 }
  })

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

  function down(e: PointerEvent, mode: string) {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag = { mode, px: e.clientX, py: e.clientY, from: { ...c } }
  }

  function move(e: PointerEvent) {
    if (!drag || !box) return
    const r = box.getBoundingClientRect()
    const dx = ((e.clientX - drag.px) / r.width) * 100
    const dy = ((e.clientY - drag.py) / r.height) * 100
    const f = drag.from
    let { x, y, w, h } = f
    if (drag.mode === 'move') {
      x = clamp(f.x + dx, 0, 100 - f.w)
      y = clamp(f.y + dy, 0, 100 - f.h)
    } else {
      const left = drag.mode.includes('l')
      const top = drag.mode.includes('t')
      const nx = clamp(left ? f.x + dx : f.x + f.w + dx, 0, 100)
      const ny = clamp(top ? f.y + dy : f.y + f.h + dy, 0, 100)
      const ax = left ? f.x + f.w : f.x
      const ay = top ? f.y + f.h : f.y
      x = Math.min(nx, ax)
      w = Math.max(MIN, Math.abs(nx - ax))
      y = Math.min(ny, ay)
      h = Math.max(MIN, Math.abs(ny - ay))
      x = Math.min(x, 100 - w)
      y = Math.min(y, 100 - h)
    }
    c = { x, y, w, h }
  }

  const up = () => (drag = null)
  const save = (v: Crop | null) => {
    onsave(v)
    open = false
  }
</script>

<Sheet bind:open title="Cắt ảnh" wide>
  <div class="wrap">
    <div class="pic" bind:this={box}>
      <img src={url} alt="Ảnh gốc" draggable="false" />
      <div
        class="frame"
        role="presentation"
        style:left="{c.x}%"
        style:top="{c.y}%"
        style:width="{c.w}%"
        style:height="{c.h}%"
        onpointerdown={(e) => down(e, 'move')}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
      >
        {#each ['tl', 'tr', 'bl', 'br'] as k (k)}
          <span class="h {k}" role="presentation" onpointerdown={(e) => { e.stopPropagation(); down(e, k) }} onpointermove={move} onpointerup={up} onpointercancel={up}></span>
        {/each}
      </div>
    </div>
    <p class="num hint">{cropText(c)}</p>
    <div class="row">
      <Button variant="primary" icon="check" onclick={() => save(c)}>Lưu</Button>
      <Button onclick={() => save(null)}>Dùng cả ảnh</Button>
    </div>
  </div>
</Sheet>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .pic { position: relative; touch-action: none; user-select: none; line-height: 0; }
  .pic img { width: 100%; height: auto; display: block; border-radius: var(--r-ctl); }
  .frame { position: absolute; border: 2px solid var(--accent); box-shadow: 0 0 0 100vmax oklch(0.2 0.01 250 / 0.5); cursor: move; touch-action: none; }
  .h { position: absolute; width: 28px; height: 28px; background: var(--accent); border: 2px solid var(--surface); border-radius: 50%; touch-action: none; }
  .tl { left: -6px; top: -6px; cursor: nwse-resize; }
  .tr { right: -6px; top: -6px; cursor: nesw-resize; }
  .bl { left: -6px; bottom: -6px; cursor: nesw-resize; }
  .br { right: -6px; bottom: -6px; cursor: nwse-resize; }
  .hint { font-size: var(--fs-sm); color: var(--muted); }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .pic { overflow: hidden; }
</style>
