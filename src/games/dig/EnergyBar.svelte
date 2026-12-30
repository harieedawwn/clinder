<script lang="ts">
  // Four charges filling with ink. The whole bar is the button that opens the questions.
  import { MAX_CHARGES } from '../../core/dig/config'

  let { charges, part, disabled, onopen }: {
    charges: number
    /** Fill of the charge in progress, 0–1. */
    part: number
    disabled: boolean
    onopen: () => void
  } = $props()

  const full = $derived(charges >= MAX_CHARGES)
</script>

<button class="bar" class:ready={charges > 0} class:full {disabled} onclick={onopen} aria-label="Năng lượng: {charges} trên {MAX_CHARGES}. Trả lời câu hỏi để nhận bom">
  <span class="cells">
    {#each { length: MAX_CHARGES }, k (k)}
      <span class="cell" class:on={k < charges}><i style:transform="scaleX({k < charges ? 1 : k === charges ? part : 0})"></i></span>
    {/each}
  </span>
  <span class="word">{charges ? `Trả lời ${charges} câu` : 'Năng lượng'}</span>
</button>

<style>
  .bar {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px;
    width: 100%; min-height: 44px; min-width: 0; padding: 0 6px 0 12px; border-radius: var(--r-ctl);
    background: var(--raised); border: 1px solid var(--line); color: var(--muted); font-size: var(--fs-sm); font-weight: 500;
    transition: transform 120ms var(--ease-out);
  }
  .bar:not(:disabled):active { transform: scale(0.985); }
  .cells { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; min-width: 0; }
  .cell { height: 14px; border-radius: 4px; background: color-mix(in srgb, var(--ink) 11%, transparent); overflow: hidden; }
  .cell i { display: block; height: 100%; background: var(--mark-strong); transform-origin: left; transition: transform 320ms var(--ease-out); }
  .word { padding: 7px 10px; border-radius: var(--r-chip); line-height: 1.4; font-variant-numeric: tabular-nums; }
  .ready { color: var(--ink); }
  .ready .word { background: var(--accent); color: var(--on-accent); font-weight: 600; }
  .bar:disabled .word { opacity: 0.55; }
  .full { animation: swell 420ms var(--ease-out) 1; }
  @keyframes swell { 40% { transform: scale(1.03); } }
  :global([data-motion='reduce']) .full { animation: none; }
  @media (prefers-reduced-motion: reduce) { .full { animation: none; } }
</style>
