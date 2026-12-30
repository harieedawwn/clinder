<!-- "Chọn cách học": square-ish tiles, each with a preview of the mode (from the mode registry). -->
<script lang="ts">
  import { play } from '../../lib/sound'
  import type { StudyMode } from '../../modes/registry'
  import ModeArt from '../../ui/ModeArt.svelte'

  let { modes, value = $bindable() }: { modes: StudyMode[]; value: string } = $props()
</script>

<div class="modes" role="radiogroup" aria-label="Chọn cách học">
  {#each modes as m (m.id)}
    {@const on = value === m.id}
    <button class="tile press" class:on role="radio" aria-checked={on} data-mode={m.id} onclick={() => { play('select'); value = m.id }}>
      <span class="art"><ModeArt id={m.id} {on} /></span>
      <span class="name">{m.label}</span>
    </button>
  {/each}
</div>

<style>
  .modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .tile {
    display: flex; flex-direction: column; gap: 8px; min-width: 0; aspect-ratio: 5 / 4; padding: 12px 8px 10px;
    border-radius: 18px; background: var(--well); transition: transform var(--t-std) var(--spring), background-color var(--t-std), box-shadow var(--t-std);
  }
  .tile.on { background: var(--accent-soft); box-shadow: inset 0 0 0 2.5px var(--accent); }
  .art { flex: 1; min-height: 0; }
  @media (min-width: 900px) { .tile { aspect-ratio: 3 / 2; } }
  .name { font-size: var(--fs-sm); font-weight: 600; line-height: 1.4; }
  .on .name { color: var(--accent); }
</style>
