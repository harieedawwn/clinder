<!-- Filter chip: 8px radius, 1px line, selected = --ink fill with --surface text. Toggle button. -->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { play } from '../lib/sound'

  let { on = false, onclick, children }: { on?: boolean; onclick: () => void; children?: Snippet } = $props()
</script>

<button type="button" class="chip" class:on aria-pressed={on} onclick={() => { play('select'); onclick() }}>{@render children?.()}</button>

<style>
  .chip {
    min-height: 40px; max-width: 100%; padding: 0 12px; border-radius: var(--r-chip);
    font-size: var(--fs-sm); color: var(--ink); background: var(--well); text-align: left; overflow-wrap: anywhere;
    transition: background-color var(--t-std) var(--ease-out), color var(--t-std) var(--ease-out);
  }
  .chip.on { background: var(--accent); color: var(--on-accent); }
  .chip :global(.num) { font-weight: 600; }
</style>
