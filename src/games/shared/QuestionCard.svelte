<script lang="ts">
  // The question card all games share (docs/spec/games.md §1): answer UI from src/play, hint, feedback, explain panel.
  import { isAnswered } from '../../core/attempt'
  import { gradeItem, type Answer } from '../../core/grade'
  import type { Item } from '../../core/types'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import { REGISTRY } from '../../play/registry'
  import Rich from '../../render/Rich.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'

  export interface Revealed {
    ok: boolean
    score: number
    hinted: boolean
  }

  let { item, seed, fast = false, onreveal, onresolve }: {
    item: Item
    seed: number
    /** Timed stages: a right answer moves on at once and explanations show for wrong answers only. */
    fast?: boolean
    /** The answer is checked (timers pause here). */
    onreveal?: (r: Revealed) => void
    /** The learner moved on (tap, button, or the short automatic hold). */
    onresolve: (r: Revealed) => void
  } = $props()

  let answer = $state<Answer>()
  let revealed = $state<Revealed | null>(null)
  let hinted = $state(false)
  let shownAt = 0
  let timer = 0
  let done = false

  const Kind = $derived(REGISTRY[item.kind])
  const oneTap = $derived((item.kind === 'mcq' && !item.multi) || item.kind === 'tf')
  const ownPrompt = $derived(item.kind === 'cloze' || item.kind === 'flash' || item.kind === 'spot')
  const needsTap = $derived(!!revealed && !!item.explain && !(revealed.ok && fast))
  const ready = $derived(isAnswered(answer))

  $effect(() => () => clearTimeout(timer))

  function change(a: Answer) {
    if (revealed) return
    answer = a
    if (oneTap && (a.kind === 'mcq' || (a.kind === 'tf' && a.marks.every((m) => m !== null)))) check(a)
  }

  function check(a: Answer | undefined = answer) {
    if (revealed || !a) return
    const score = gradeItem(item, a) ?? 0
    const ok = score >= 1
    revealed = { ok, score, hinted }
    shownAt = Date.now()
    play(ok ? 'check' : 'error')
    buzz(ok ? 'good' : 'bad')
    onreveal?.(revealed)
    if (!(item.explain && !(ok && fast))) timer = window.setTimeout(resolve, ok ? (fast ? 450 : 700) : 900)
  }

  /** Time ran out: reveal the answer as wrong. */
  export function timeout() {
    if (revealed) return
    revealed = { ok: false, score: 0, hinted }
    shownAt = Date.now()
    play('error')
    onreveal?.(revealed)
    if (!item.explain) timer = window.setTimeout(resolve, 900)
  }

  function resolve() {
    // the Tiếp tục button and the tap-anywhere handler both fire for one click: advance once
    if (!revealed || done) return
    done = true
    clearTimeout(timer)
    timer = 0
    onresolve(revealed)
  }

  /** One tap anywhere continues, but not the tap that gave the answer. */
  function tapAway() {
    // the click that pressed Tiếp tục bubbles here after the owner has dropped the question: `done` goes first
    if (!done && needsTap && Date.now() - shownAt > 300) resolve()
  }

  function askHint() {
    hinted = true
    play('expand')
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="tap" class:wrong={revealed && !revealed.ok} onclick={tapAway}>
  <IndexCard>
    <article class="inner">
      {#if !ownPrompt}<div class="prompt" role="heading" aria-level="2"><Rich src={item.prompt} /></div>{/if}
      {#if hinted && item.hint}<div class="more"><Rich src={item.hint} /></div>{/if}
      {#if Kind}
        <Kind {item} {answer} onanswer={change} {seed} locked={!!revealed} reveal={!!revealed} score={revealed?.score} />
      {/if}
      {#if !revealed}
        <div class="acts">
          {#if item.hint && !hinted}<Button variant="quiet" icon="hint" sound={false} onclick={askHint}>Gợi ý (một nửa điểm)</Button>{/if}
          {#if !oneTap}<Button variant="primary" icon="check" disabled={!ready} onclick={() => check()}>Kiểm tra</Button>{/if}
        </div>
      {:else}
        <p class="verdict" class:good={revealed.ok} role="status">{revealed.ok ? 'Đúng' : revealed.score > 0 ? 'Đúng một phần' : 'Sai'}</p>
        {#if needsTap && item.explain}
          <div class="explain open"><div><div class="more"><Rich src={item.explain} /></div></div></div>
          <Button variant="primary" icon="next" onclick={resolve}>Tiếp tục</Button>
        {/if}
      {/if}
    </article>
  </IndexCard>
</div>

<style>
  .tap { min-width: 0; }
  .tap.wrong { animation: nudge 120ms var(--ease-out, ease-out); }
  @keyframes nudge { 25% { transform: translateX(-2px); } 75% { transform: translateX(2px); } }
  .inner { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-content: start; min-width: 0; }
  .prompt { font-size: var(--fs-lg); font-weight: 500; line-height: 1.5; overflow-wrap: anywhere; min-width: 0; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .verdict { font-weight: 600; color: var(--bad); }
  .verdict.good { color: var(--good); }
  .more { padding: 12px 14px; border-radius: var(--r-ctl); background: var(--bg); line-height: 1.55; overflow-wrap: anywhere; min-width: 0; }
  .explain { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 200ms var(--ease-out, ease-out); }
  .explain > div { overflow: hidden; min-height: 0; }
  .explain.open { grid-template-rows: 1fr; }
  @starting-style { .explain.open { grid-template-rows: 0fr; } }
  @media (prefers-reduced-motion: reduce) { .tap.wrong { animation: none; } .explain { transition: none; } }
  :global([data-motion='reduce']) .tap.wrong { animation: none; }
</style>
