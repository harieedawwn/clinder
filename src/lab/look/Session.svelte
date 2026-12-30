<script lang="ts">
  // Full-screen session that grows out of a mode tile and folds back into whatever opened it (v3-look §2.2).
  import { tick } from 'svelte'
  import { QUESTIONS } from './demo'
  import Ic from './Ic.svelte'
  import { backwards, CLOSE_MS, cover, done, OPEN_MS, reduced, SETTLE } from './motion'
  import Quiz from './Quiz.svelte'
  import Score from './Score.svelte'

  let dialog: HTMLDialogElement
  let inner = $state<HTMLElement>()
  let shown = $state(false)
  let wrong = $state<number[] | null>(null)
  let round = $state(0)
  let source: HTMLElement | null = null
  let anims: Animation[] = []

  /** `back` is where the screen returns on close when `from` is gone by then. */
  export async function open(from: HTMLElement, back: HTMLElement | null, after?: () => void) {
    const rect = from.getBoundingClientRect()
    const css = getComputedStyle(from)
    const [radius, color] = [css.borderRadius, css.backgroundColor]
    source = back ?? from
    wrong = null
    round++
    shown = true
    await tick()
    dialog.showModal()
    run(rect, radius, color, true)
    if (await done(anims)) { anims.forEach((a) => a.cancel()); after?.() }
  }

  function run(rect: DOMRect, radius: string, color: string, opening: boolean) {
    anims.forEach((a) => a.cancel())
    const o: KeyframeAnimationOptions = { duration: opening ? OPEN_MS : CLOSE_MS, easing: SETTLE, fill: 'both' }
    const go = (el: Element, f: Keyframe[], extra: KeyframeAnimationOptions = {}) => el.animate(opening ? f : backwards(f), { ...o, ...extra })
    if (reduced()) { anims = [go(dialog, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 })]; return }
    const { frame } = cover(dialog, rect, radius)
    const ground = getComputedStyle(dialog).backgroundColor
    anims = [go(dialog, [{ ...frame, backgroundColor: color }, { transform: 'none', clipPath: 'inset(0 round 0px)', backgroundColor: ground }])]
    if (inner) anims.push(go(inner, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 0, transform: 'translateY(20px)', offset: 0.2 }, { opacity: 1, transform: 'none' }]))
  }

  async function close() {
    if (!source) return
    const rect = source.getBoundingClientRect()
    run(rect, getComputedStyle(source).borderRadius, getComputedStyle(source).backgroundColor, false)
    if (!(await done(anims))) return
    dialog.close()
    anims.forEach((a) => a.cancel())
    shown = false
  }

  const score = $derived(wrong ? ((QUESTIONS.length - wrong.length) / QUESTIONS.length) * 10 : 0)
</script>

<dialog bind:this={dialog} class="look-top" aria-label="Luyện tập" oncancel={(e) => { e.preventDefault(); void close() }}>
  {#if shown}
    <div class="inner" bind:this={inner}>
      <button class="look-btn round tap" aria-label="Thoát" onclick={close}><Ic name="x" size={20} /></button>
      {#if wrong}<Score {score} right={QUESTIONS.length - wrong.length} total={QUESTIONS.length} {wrong} onagain={() => { wrong = null; round++ }} />
      {:else}{#key round}<Quiz onfinish={(w) => (wrong = w)} />{/key}{/if}
    </div>
  {/if}
</dialog>

<style>
  dialog { position: fixed; inset: 0; width: 100%; max-width: none; height: 100%; max-height: none; padding: 0; border: 0; background: var(--bg); color: var(--ink); overflow: hidden auto; overscroll-behavior: contain; }
  dialog::backdrop { background: none; }
  .inner {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: min(720px, 100%); margin: 0 auto;
    padding: calc(12px + var(--safe-t)) 16px calc(24px + var(--safe-b));
  }
</style>
