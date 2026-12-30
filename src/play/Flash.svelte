<script lang="ts">
  import { onDestroy } from 'svelte'
  import Rich from '../render/Rich.svelte'
  import type { FlashItem } from '../core/types'
  import { play } from '../lib/sound'
  import Remember from './Remember.svelte'
  import type { KindProps } from './registry'

  let { item, answer, onanswer, locked, onnext }: KindProps<FlashItem> = $props()

  const rating = $derived(answer?.kind === 'flash' ? answer.rating : null)
  let back = $state(false)
  /** Finger offset while swiping. */
  let dx = $state(0)
  let start: { x: number; y: number } | null = null
  let swiped = false
  let timer = 0
  onDestroy(() => clearTimeout(timer))

  const SWIPE = 72

  function flip() {
    if (swiped) return void (swiped = false)
    back = !back
    play(back ? 'expand' : 'collapse')
  }

  /** Mark the card, then move on (the last card stays put). */
  function mark(m: 'again' | 'known') {
    if (locked) return
    play(m === 'known' ? 'success' : 'select')
    if (m !== rating) onanswer({ kind: 'flash', rating: m })
    clearTimeout(timer)
    timer = window.setTimeout(() => onnext?.(), 260)
  }

  function down(e: PointerEvent) {
    swiped = false
    if (!locked && e.pointerType !== 'mouse') start = { x: e.clientX, y: e.clientY }
  }
  function move(e: PointerEvent) {
    if (!start) return
    const x = e.clientX - start.x
    dx = Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - start.y) ? x : 0
  }
  function up() {
    if (!start) return
    start = null
    const x = dx
    dx = 0
    if (Math.abs(x) > 8) swiped = true
    if (Math.abs(x) >= SWIPE) mark(x > 0 ? 'known' : 'again')
  }
  function cancel() {
    start = null
    dx = 0
  }

  /** Keys 1–2 mark once the back is shown; any digit flips first. */
  export function choose(n: number) {
    if (!back) return flip()
    if (n === 1) mark('again')
    else if (n === 2) mark('known')
  }

  /** ← chưa nhớ, → nhớ (same as swiping). */
  export function swipe(dir: 1 | -1) {
    mark(dir > 0 ? 'known' : 'again')
  }
</script>

<button
  class="flip" class:back class:drag={dx !== 0} aria-pressed={back} aria-label={back ? 'Mặt sau' : 'Mặt trước'} data-noswipe
  style:--dx="{dx}px" onclick={flip} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={cancel}
>
  <span class="face front" aria-hidden={back}><Rich inline src={item.prompt} /></span>
  <span class="face rear" aria-hidden={!back}><Rich src={item.back} /></span>
  {#if Math.abs(dx) >= SWIPE}<span class="hint" class:good={dx > 0} aria-hidden="true">{dx > 0 ? 'Nhớ' : 'Chưa nhớ'}</span>{/if}
</button>

{#if !locked}<p class="how">Vuốt phải (→): nhớ · trái (←): chưa nhớ</p>{/if}
<Remember {rating} {locked} onpick={mark} />

<style>
  .flip {
    display: grid; grid-template-columns: minmax(0, 1fr); width: 100%; min-height: 220px; perspective: 1200px;
    border-radius: var(--r-card); text-align: center; -webkit-tap-highlight-color: transparent;
    position: relative; touch-action: pan-y; user-select: none; -webkit-user-select: none;
    transform: translateX(var(--dx, 0px)) rotate(calc(var(--dx, 0px) / 1px * 0.02deg));
    transition: transform var(--t-std) var(--ease-out);
  }
  .flip.drag { transition: none; }
  .hint {
    position: absolute; top: 12px; right: 12px; z-index: 2; padding: 4px 10px; border-radius: var(--r-chip);
    background: var(--raised); border: 1px solid var(--line); color: var(--bad); font-size: var(--fs-sm); font-weight: 600;
  }
  .hint.good { color: var(--good); right: auto; left: 12px; }
  .how { margin-bottom: -8px; font-size: var(--fs-xs); color: var(--muted); text-align: center; }
  :global([data-motion='reduce']) .flip { transform: none; }
  .face {
    grid-area: 1 / 1; position: relative; display: grid; place-items: center; padding: 24px 20px;
    border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface); box-shadow: var(--shadow);
    font-size: var(--fs-lg); line-height: 1.5; overflow-wrap: anywhere;
    backface-visibility: hidden; -webkit-backface-visibility: hidden;
    transition: transform var(--t-large) var(--ease-out), opacity var(--t-micro) linear;
  }
  .face::before { content: ''; position: absolute; top: 0; bottom: 0; left: 18px; width: 1px; background: var(--accent-soft); }
  .front { font-size: var(--fs-xl); font-weight: 600; }
  .rear { transform: rotateY(180deg); text-align: left; place-items: center start; }
  .back .front { transform: rotateY(-180deg); }
  .back .rear { transform: rotateY(0); }
  /* Reduced motion: crossfade instead of the 3D turn. */
  :global([data-motion='reduce']) .flip .face { transform: none; }
  :global([data-motion='reduce']) .rear, :global([data-motion='reduce']) .back .front { opacity: 0; }
  :global([data-motion='reduce']) .back .rear { opacity: 1; }
</style>
