<script lang="ts">
  // Glass sheet that grows out of the element that opened it and returns there (v3-look §2.1). Interruptible; drag down to close.
  import { tick, type Snippet } from 'svelte'
  import { lens, probe } from './glass.svelte'
  import Ic from './Ic.svelte'
  import { backwards, CLOSE_MS, cover, done, fly, OPEN_MS, reduced, SETTLE } from './motion'

  let { title, icon, children, foot }: { title: string; icon?: Snippet; children: Snippet; foot?: Snippet } = $props()

  let dialog: HTMLDialogElement
  let panel = $state() as HTMLDivElement
  let shadow = $state() as HTMLDivElement
  let skin = $state() as HTMLDivElement
  let source: HTMLElement | null = null
  let phase = $state<'shut' | 'open' | 'closing'>('shut')
  let running: Animation[] = []
  let drag = $state(0)
  let dragging = $state(false)
  let grab = { y: 0, t: 0 }

  export async function open(from: HTMLElement): Promise<void> {
    if (phase === 'closing') return turn(1)
    if (phase === 'open') return
    source = from
    phase = 'open'
    drag = 0
    await tick()
    dialog.showModal()
    probe()
    play(true)
  }

  export function close(): void {
    if (phase !== 'open') return
    phase = 'closing'
    if (running.some((a) => a.playState === 'running')) turn(-1)
    else play(false)
  }

  /** Close for good without the trip back (the sheet hands over to another surface). */
  export function drop(): void {
    running.forEach((a) => a.cancel())
    finish()
  }

  function turn(rate: 1 | -1) {
    phase = rate === 1 ? 'open' : 'closing'
    running.forEach((a) => { a.playbackRate = rate; a.play() })
    void settle()
  }

  function play(opening: boolean) {
    running.forEach((a) => a.cancel())
    if (!source) return
    const go = (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions = {}) =>
      el.animate(opening ? frames : backwards(frames), { duration: opening ? OPEN_MS : CLOSE_MS, easing: SETTLE, fill: 'both', ...o })
    if (reduced()) {
      running = [go(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' })]
    } else {
      const rect = source.getBoundingClientRect()
      const css = getComputedStyle(source)
      const end = { transform: 'none', clipPath: `inset(0 round ${getComputedStyle(panel).borderRadius})` }
      const { frame, shift } = cover(panel, rect, css.borderRadius)
      skin.style.background = css.backgroundColor
      running = [
        go(panel, [frame, end]),
        go(shadow, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }]),
        go(skin, [{ opacity: 1 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], { easing: 'linear' }),
      ]
      const from = source
      for (const el of panel.querySelectorAll<HTMLElement>('[data-fly]')) {
        const twin = from.querySelector<HTMLElement>(`[data-fly='${el.dataset.fly}']`)
        if (twin) running.push(go(el, [fly(el, twin, shift), { transformOrigin: '0 0', transform: 'none' }]))
      }
      for (const el of panel.querySelectorAll('[data-late]')) running.push(go(el, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], { easing: 'linear' }))
      from.style.visibility = 'hidden'
    }
    void settle()
  }

  async function settle() {
    const mine = running
    if (!(await done(mine)) || mine !== running) return
    if (phase === 'closing') finish()
    else mine.forEach((a) => a.cancel())
  }

  function finish() {
    dialog?.close()
    running.forEach((a) => a.cancel())
    running = []
    if (source) source.style.visibility = ''
    drag = 0
    phase = 'shut'
  }

  function down(e: PointerEvent) {
    if (e.button !== 0 || innerWidth >= 600 || (e.target as HTMLElement).closest('button')) return
    dragging = true
    grab = { y: e.clientY - drag, t: performance.now() }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    const d = e.clientY - grab.y
    if (dragging) drag = d > 0 ? d : d / 6 // rubber band when pulled up
  }
  function up() {
    if (!dragging) return
    dragging = false
    if (drag > 120 || (drag > 24 && drag / (performance.now() - grab.t) > 0.6)) close()
    else drag = 0
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Esc closes for keyboards) -->
<dialog bind:this={dialog} class="look-top" class:closing={phase === 'closing'} aria-label={title}
  oncancel={(e) => { e.preventDefault(); close() }} onclick={(e) => { if (e.target === dialog) close() }}>
  {#if phase !== 'shut'}
    <div class="frame" class:held={dragging} style:transform={drag ? `translateY(${drag}px)` : undefined}>
      <div class="shadow" bind:this={shadow}></div>
      <div class="panel glass" bind:this={panel} use:lens={28}>
        <div class="skin" bind:this={skin}></div>
        <!-- svelte-ignore a11y_no_static_element_interactions (drag is a pointer extra) -->
        <header onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
          {@render icon?.()}
          <h2 data-fly="title">{title}</h2>
          <button class="look-btn round tap" data-late aria-label="Đóng" onclick={close}><Ic name="x" size={20} /></button>
        </header>
        <div class="body" data-late>{@render children()}</div>
        {#if foot}<footer data-late>{@render foot()}</footer>{/if}
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; max-height: none; padding: 0; border: 0;
    background: transparent; color: var(--ink); overflow: hidden;
  }
  dialog[open] { display: grid; grid-template-columns: minmax(0, 1fr); align-items: end; }
  dialog::backdrop { background: rgb(10 10 14 / 0.30); animation: dim 300ms both; transition: opacity 280ms; }
  .closing::backdrop { opacity: 0; }
  @keyframes dim { from { opacity: 0; } }
  .frame { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; transition: transform 420ms var(--ease-out); }
  .frame.held { transition: none; }
  .frame > * { grid-area: 1 / 1; }
  .panel, .shadow { border-radius: var(--r-sheet) var(--r-sheet) 0 0; }
  .shadow { box-shadow: var(--float); }
  .panel { display: flex; flex-direction: column; min-width: 0; max-height: calc(100dvh - 40px - var(--safe-t)); overflow: hidden; }
  .skin { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
  header { position: relative; display: flex; align-items: flex-start; gap: 12px; padding: 20px 16px 8px 20px; touch-action: none; user-select: none; }
  h2 { flex: 1; min-width: 0; font-size: var(--fs-lg); line-height: 1.35; padding-top: 10px; overflow-wrap: anywhere; }
  .body { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 20px 20px; }
  footer { position: relative; padding: 12px 20px calc(16px + var(--safe-b)); }
  @media (min-width: 600px) {
    dialog[open] { place-items: center; }
    .frame { width: min(540px, calc(100% - 48px)); }
    .panel, .shadow { border-radius: var(--r-sheet); }
    .panel { max-height: min(800px, calc(100dvh - 48px)); }
    header { touch-action: auto; }
    footer { padding-bottom: 20px; }
  }
</style>
