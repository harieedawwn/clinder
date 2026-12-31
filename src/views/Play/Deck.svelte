<script lang="ts">
  // The question cards as a stack: only the top card is mounted, the two behind are bare surfaces.
  // On touch the top card follows the finger; past the threshold it flies off (flash: marks, too).
  import { deal, leave } from './deal'
  import ItemView from './ItemView.svelte'
  import type { Player } from './player.svelte'

  let { player }: { player: Player } = $props()

  const behind = $derived(Math.min(2, player.items.length - 1 - player.pos))

  // Never start a swipe on something that needs the finger itself.
  const OWN = 'input, textarea, select, [contenteditable="true"], [data-noswipe]'
  const FAR = 72
  const FLICK = 0.5 // px per ms
  /** Which side a marked card leaves from (1 = right); plain navigation leaves to the left. */
  let side = -1

  let deck: HTMLDivElement
  let drag: { id: number; x: number; y: number; card: HTMLElement; on: boolean; dx: number; lastX: number; t: number; v: number } | null = null
  let dragged = false

  /** A wide formula or table inside the card scrolls sideways instead. */
  function scrollsSideways(el: HTMLElement | null, card: HTMLElement): boolean {
    for (; el && el !== card; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
    }
    return false
  }

  const marking = () => player.item.kind === 'flash' && !player.locked(player.item.id)
  /** Nothing to go to on that side. */
  const blocked = (dx: number) => !marking() && (dx < 0 ? player.last : player.pos === 0)

  function down(e: PointerEvent) {
    dragged = false
    if (drag || e.pointerType === 'mouse') return
    const target = e.target as HTMLElement
    const card = target.closest<HTMLElement>('.slot')
    if (!card || card.classList.contains('gone') || target.closest(OWN) || scrollsSideways(target, card)) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, card, on: false, dx: 0, lastX: e.clientX, t: e.timeStamp, v: 0 }
  }

  function move(e: PointerEvent) {
    const d = drag
    if (!d || e.pointerId !== d.id) return
    const x = e.clientX - d.x
    if (!d.on) {
      const y = Math.abs(e.clientY - d.y)
      if (y > 10 && y > Math.abs(x)) return void (drag = null) // a scroll, not a swipe
      if (Math.abs(x) <= 10 || Math.abs(x) < y * 1.2) return
      d.on = dragged = true
      deck.setPointerCapture(d.id)
      d.card.style.transition = 'none'
    }
    const dt = e.timeStamp - d.t
    if (dt > 0) d.v = (e.clientX - d.lastX) / dt
    d.lastX = e.clientX
    d.t = e.timeStamp
    d.dx = blocked(x) ? x * 0.2 : x
    const still = document.documentElement.dataset.motion === 'reduce'
    d.card.style.transform = `translate3d(${d.dx}px,0,0)${still ? '' : ` rotate(${d.dx * 0.03}deg)`}`
    d.card.dataset.dx = String(d.dx)
    if (marking() && Math.abs(d.dx) >= FAR) d.card.dataset.tip = d.dx > 0 ? 'Nhớ' : 'Chưa nhớ'
    else delete d.card.dataset.tip
  }

  function settle(card: HTMLElement) {
    card.style.transition = 'transform var(--t-large) var(--spring)'
    card.style.transform = ''
    delete card.dataset.dx
    delete card.dataset.tip
  }

  function up(e: PointerEvent) {
    const d = drag
    if (!d || e.pointerId !== d.id) return
    drag = null
    if (!d.on) return
    const flick = Math.abs(d.v) > FLICK && Math.sign(d.v) === Math.sign(d.dx) && Math.abs(d.dx) > 28 && e.timeStamp - d.t < 80
    if (e.type === 'pointercancel' || (Math.abs(d.dx) < FAR && !flick) || blocked(d.dx)) return settle(d.card)
    const dir = d.dx > 0 ? 1 : -1
    const at = player.pos
    if (marking()) {
      side = dir
      player.swipe(dir, true)
    } else if (dir < 0) player.next()
    else player.prev()
    if (player.pos === at) settle(d.card)
    // The outro has read `side` by the next frame.
    requestAnimationFrame(() => (side = -1))
  }

  function swallow(e: MouseEvent) {
    if (!dragged) return
    dragged = false
    e.stopPropagation()
    e.preventDefault()
  }

  // A long explanation may have scrolled the page: the next card starts at its top.
  // The offset is noted while scrolling: asking for it during a swap would force a layout.
  let scrolled = false
  $effect(() => {
    void player.item.id
    if (scrolled) window.scrollTo(0, 0)
  })
</script>

<svelte:window onscroll={() => (scrolled = window.scrollY > 0)} />

<div
  class="deck" class:n1={behind >= 1} class:n2={behind >= 2} role="presentation" bind:this={deck}
  onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onclickcapture={swallow}
>
  {#key player.item.id}
    <div class="slot" in:deal={{ dir: player.dir }} out:leave={{ dir: player.dir, side }} onoutrostart={(e) => e.currentTarget.classList.add('gone')}>
      <ItemView {player} item={player.item} />
    </div>
  {/key}
</div>

<style>
  .deck { display: grid; grid-template-columns: minmax(0, 1fr); position: relative; isolation: isolate; touch-action: pan-y; margin: 20px 4px 4px; }
  .slot { grid-area: 1 / 1; position: relative; z-index: 1; min-width: 0; transform-origin: 50% 0; }
  .slot > :global(.card) { height: 100%; }
  /* The leaving card is out of the flow, so the new one takes its place at once. */
  .slot:global(.gone) { position: absolute; top: 0; left: 0; right: 0; min-height: 100%; pointer-events: none; }
  .slot:global([data-tip])::after {
    content: attr(data-tip); position: absolute; top: 12px; right: 12px; z-index: 2; padding: 4px 10px; border-radius: var(--r-chip);
    background: var(--raised); border: 1px solid var(--line); color: var(--bad); font-size: var(--fs-sm); font-weight: 600;
  }
  .slot:global([data-tip='Nhớ'])::after { color: var(--good); right: auto; left: 12px; }
  /* The pile: surfaces only, peeking above the card (its bottom may run under the controls), while cards are left. */
  .deck::before, .deck::after {
    content: ''; position: absolute; inset: 0; border-radius: var(--r-card); background: var(--surface);
    border: 1px solid var(--line); transform-origin: 50% 0; opacity: 0; pointer-events: none;
  }
  .deck::before { z-index: -1; transform: translate3d(0, -9px, 0) scale(0.965) rotate(0.8deg); }
  .deck::after { z-index: -2; transform: translate3d(0, -17px, 0) scale(0.93) rotate(-0.9deg); background: color-mix(in srgb, var(--surface) 82%, var(--bg)); }
  .deck.n1::before, .deck.n2::after { opacity: 1; }
  /* Wide windows: one card size for the whole set, so the controls stay put. */
  @media (min-width: 700px) { .deck { min-height: clamp(360px, calc(100dvh - 310px), 600px); } }
</style>
