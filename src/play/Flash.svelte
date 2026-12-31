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
  let timer = 0
  onDestroy(() => clearTimeout(timer))

  function flip() {
    back = !back
    play(back ? 'expand' : 'collapse')
  }

  /** Mark the card, then move on (the last card stays put); a swiped card leaves at once. */
  function mark(m: 'again' | 'known', now = false) {
    if (locked) return
    play(m === 'known' ? 'success' : 'select')
    if (m !== rating) onanswer({ kind: 'flash', rating: m })
    clearTimeout(timer)
    if (now) onnext?.()
    else timer = window.setTimeout(() => onnext?.(), 260)
  }

  /** Keys 1–2 mark once the back is shown; any digit flips first. */
  export function choose(n: number) {
    if (!back) return flip()
    if (n === 1) mark('again')
    else if (n === 2) mark('known')
  }

  /** ← chưa nhớ, → nhớ (same as swiping). */
  export function swipe(dir: 1 | -1, now = false) {
    mark(dir > 0 ? 'known' : 'again', now)
  }
</script>

<button class="flip" class:back aria-pressed={back} aria-label={back ? 'Mặt sau' : 'Mặt trước'} onclick={flip}>
  <span class="face front" aria-hidden={back}><Rich inline src={item.prompt} /></span>
  <span class="face rear" aria-hidden={!back}><Rich src={item.back} /></span>
</button>

{#if !locked}<p class="how">Vuốt phải (→): nhớ · trái (←): chưa nhớ</p>{/if}
<Remember {rating} {locked} onpick={mark} />

<style>
  .flip {
    display: grid; grid-template-columns: minmax(0, 1fr); width: 100%; min-height: 220px; perspective: 1200px;
    border-radius: var(--r-card); text-align: center; -webkit-tap-highlight-color: transparent;
    position: relative; user-select: none; -webkit-user-select: none;
  }
  .how { margin-bottom: -8px; font-size: var(--fs-xs); color: var(--muted); text-align: center; }
  .face {
    grid-area: 1 / 1; position: relative; display: grid; place-items: center; padding: 24px 20px;
    border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface);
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
