<script lang="ts">
  // Result: the score rolls like an odometer, wrong questions are dealt in (v3-look §2.6).
  import { onMount } from 'svelte'
  import Rich from '../../render/Rich.svelte'
  import { LETTERS, QUESTIONS } from './demo'
  import Ic from './Ic.svelte'

  let { score, right, total, wrong, onagain }: { score: number; right: number; total: number; wrong: number[]; onagain: () => void } = $props()
  const text = $derived(score.toLocaleString('vi-VN', { maximumFractionDigits: 1 }))
  let go = $state(false)
  onMount(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => (go = true)))
    return () => cancelAnimationFrame(id)
  })
</script>

<div class="result" class:go>
  <div class="score num" role="img" aria-label="{text} trên 10">
    {#each text as ch, i (i)}
      {#if /\d/.test(ch)}
        <span class="wheel"><span class="reel" style:--to={10 + Number(ch)} style:--d="{i * 110}ms">{#each { length: 20 } as _, n (n)}<span>{n % 10}</span>{/each}</span></span>
      {:else}<span>{ch}</span>{/if}
    {/each}
    <span class="of">/10</span>
  </div>
  <p>Đúng {right} trong {total} câu</p>
  <div class="wrong">
    {#each wrong as q, i (q)}
      <div class="miss" style:--d="{520 + i * 90}ms" style:--r="{i % 2 ? 3 : -3}deg">
        <span class="mark"><Ic name="x-circle" /></span>
        <div class="text"><Rich src={QUESTIONS[q].q} /><div class="ans"><Ic name="check-circle" size={20} /><b>{LETTERS[QUESTIONS[q].correct]}</b><Rich inline src={QUESTIONS[q].options[QUESTIONS[q].correct]} /></div></div>
      </div>
    {/each}
  </div>
  <button class="look-btn main tap" onclick={onagain}><Ic name="repeat" size={20} />{wrong.length ? `Làm lại ${wrong.length} câu sai` : 'Làm lại'}</button>
</div>

<style>
  .result { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .score { display: flex; align-items: baseline; font-size: 5.5rem; font-weight: 600; line-height: 1.1; letter-spacing: -0.03em; }
  .wheel { display: inline-block; height: 1.1em; overflow: hidden; }
  .reel { display: block; transform: translateY(0); }
  .reel span { display: block; height: 1.1em; }
  .go .reel { transform: translateY(calc(var(--to) * -1.1em)); transition: transform 1100ms var(--d) cubic-bezier(0.16, 1, 0.3, 1); }
  .of { margin-left: 8px; font-size: 1.75rem; font-weight: 500; letter-spacing: 0; color: var(--muted); }
  p { color: var(--muted); }
  .wrong { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; margin: 12px 0; }
  .miss {
    display: flex; gap: 12px; padding: 16px; border-radius: 20px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair);
    opacity: 0; transform: translateY(-56px) rotate(var(--r));
  }
  .go .miss { opacity: 1; transform: none; transition: transform 480ms var(--d) var(--spring), opacity 160ms var(--d); }
  .mark { color: var(--bad); }
  .text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .ans { display: flex; align-items: flex-start; gap: 8px; margin-top: 8px; color: var(--good); }
  .ans > :global(.rich) { flex: 1; min-width: 0; }
  .look-btn { min-height: 56px; }
  @media (min-width: 600px) { .look-btn { justify-self: start; } }
  @media (prefers-reduced-motion: reduce) { .go .reel, .go .miss { transition: opacity 120ms; } }
</style>
