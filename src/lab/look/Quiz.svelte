<script lang="ts">
  // Question deck: ink answers, then the page turns like a sheet and the next one lands a beat later (v3-look §2.4).
  import Rich from '../../render/Rich.svelte'
  import { LETTERS, QUESTIONS } from './demo'
  import Ic from './Ic.svelte'
  import { reduced } from './motion'
  import Option from './Option.svelte'

  let { onfinish }: { onfinish?: (wrong: number[]) => void } = $props()

  let at = $state(0)
  let answers = $state<(number | null)[]>(QUESTIONS.map(() => null))
  let shown = $state(QUESTIONS.map(() => false))
  let timer = 0
  $effect(() => () => clearTimeout(timer))

  function pick(q: number, i: number) {
    if (answers[q] !== null) return
    answers[q] = i
    timer = window.setTimeout(() => (shown[q] = true), 520)
  }

  export function next() {
    if (at < QUESTIONS.length - 1) at++
    else if (onfinish) onfinish(QUESTIONS.flatMap((q, i) => (answers[i] === q.correct ? [] : [i])))
    else { at = 0; answers = QUESTIONS.map(() => null); shown = QUESTIONS.map(() => false) }
  }

  function leave(_: Element) {
    if (reduced()) return { duration: 120, css: (t: number) => `opacity:${t}` }
    return {
      duration: 420,
      css: (t: number, u: number) => {
        const e = u * u * (3 - 2 * u)
        return `z-index:2;transform-origin:0 100%;transform:perspective(1100px) translateX(${-62 * e}%) rotateY(${-62 * e}deg) rotate(${-5 * e}deg);opacity:${t < 0.35 ? t / 0.35 : 1}`
      },
    }
  }
  function land(_: Element) {
    if (reduced()) return { duration: 120, css: (t: number) => `opacity:${t}` }
    return { delay: 90, duration: 420, css: (t: number) => { const u = (1 - t) ** 3; return `transform:translateY(${18 * u}px) scale(${1 - 0.04 * u});opacity:${Math.min(1, t * 2.5)}` } }
  }
</script>

<div class="deck">
  <div class="count num"><span>{at + 1}/{QUESTIONS.length}</span><span class="bar"><span style:transform="scaleX({(at + (shown[at] ? 1 : 0)) / QUESTIONS.length})"></span></span></div>
  <div class="pile">
    {#key at}
      {@const n = at}
      {@const q = QUESTIONS[n]}
      <article in:land out:leave>
        <div class="q"><Rich src={q.q} /></div>
        <div class="opts" role="radiogroup" aria-label="Đáp án">
          {#each q.options as o, i (i)}
            <Option letter={LETTERS[i]} text={o} picked={answers[n] === i} locked={answers[n] !== null} onpick={() => pick(n, i)}
              verdict={!shown[n] ? null : i === q.correct ? 'good' : answers[n] === i ? 'bad' : null} />
          {/each}
        </div>
        <div class="why" class:on={shown[n]} aria-hidden={!shown[n]}><Rich src={q.why} /></div>
      </article>
    {/key}
  </div>
  <button class="look-btn main tap" disabled={!shown[at]} onclick={next}>{at < QUESTIONS.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}<Ic name="arrow-right" size={20} /></button>
</div>

<style>
  .deck { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .count { display: flex; align-items: center; gap: 12px; font-size: var(--fs-sm); color: var(--muted); }
  .bar { flex: 1; height: 6px; border-radius: 3px; background: var(--well); overflow: hidden; }
  .bar span { display: block; height: 100%; border-radius: 3px; background: var(--mark-strong); transform-origin: 0 0; transition: transform 420ms var(--ease-out); }
  .pile { display: grid; grid-template-columns: minmax(0, 1fr); }
  article { grid-area: 1 / 1; min-width: 0; padding: 20px 16px 16px; border-radius: 24px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair); }
  .q { font-size: var(--fs-lg); line-height: 1.55; overflow-wrap: anywhere; }
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin-top: 16px; }
  .why { margin-top: 16px; padding: 0 4px; opacity: 0; transition: opacity 240ms 160ms; }
  .why.on { opacity: 1; }
  .look-btn { width: 100%; min-height: 56px; }
  @media (min-width: 600px) { article { padding: 28px 24px 20px; } .look-btn { width: auto; min-width: 220px; justify-self: end; } }
</style>
