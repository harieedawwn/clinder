<script lang="ts">
  // "Chưa nhớ / Nhớ" row shared by flash and essay cards (keys 1–2).
  import type { Mastery } from '../core/grade'
  import { ink } from '../lib/ink'

  let { rating, locked, onpick }: { rating: Mastery | null; locked: boolean; onpick: (m: 'again' | 'known') => void } = $props()

  const CHOICES = [['again', 'Chưa nhớ'], ['known', 'Nhớ']] as const
</script>

<div class="choices" role="radiogroup" aria-label="Đã nhớ chưa">
  {#each CHOICES as [m, label] (m)}
    <button class="choice {m}" class:sel={rating === m} role="radio" aria-checked={rating === m} aria-disabled={locked} onclick={() => onpick(m)} use:ink>{label}</button>
  {/each}
</div>

<style>
  .choices { display: flex; gap: 8px; }
  .choice {
    flex: 1; min-width: 0; min-height: 48px; padding: 6px 8px; border-radius: var(--r-ctl); border: 1px solid var(--line); background: var(--surface);
    font-size: var(--fs-sm); font-weight: 600; color: var(--muted);
    transition: color var(--t-std) var(--ease-out), background-color var(--t-std) var(--ease-out);
  }
  .choice.sel { background: var(--mark); }
  .choice.again.sel { color: var(--bad); }
  .choice.known.sel { color: var(--good); }
  .choice[aria-disabled='true'] { cursor: default; }
  @media (hover: hover) { .choice:not([aria-disabled='true']):hover { color: var(--ink); } }
</style>
