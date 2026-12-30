<script lang="ts">
  import type { Snippet } from 'svelte'
  import Ic from './Ic.svelte'
  let { look, letter, correct, children }: { look: string; letter: string; correct: boolean; children: Snippet } = $props()
</script>

<span class="row {look}" class:correct>
  <span class="bubble">{letter}</span>
  <span class="text">{@render children()}</span>
  {#if correct}<span class="icon"><Ic name="check-circle" /><span class="sr-only">Đáp án đúng</span></span>{/if}
</span>

<style>
  .row { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 6px 12px; border-radius: 14px; text-align: left; }
  .bubble { display: grid; flex: none; place-items: center; width: 28px; height: 28px; border-radius: 50%; font-size: var(--fs-sm); font-weight: 600; color: var(--muted); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--muted) 55%, transparent); }
  .text { flex: 1; min-width: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .correct { min-height: 52px; font-weight: 600; }
  .correct .bubble { box-shadow: none; }
  .sheet.correct { background: var(--good-soft); }
  .sheet.correct .bubble { background: var(--good); color: var(--surface); }
  .sheet .icon { color: var(--good); }
  .solid.correct { background: var(--good); color: var(--surface); }
  .solid.correct .bubble { background: var(--surface); color: var(--good); }
  .mark.correct { background: var(--mark); }
  .mark.correct .bubble { background: var(--ink); color: var(--surface); }
</style>
