<script lang="ts">
  import ModeArt from './ModeArt.svelte'
  import type { ModeId } from './modes'
  let { id, name, on, role = 'radio', onclick }: { id: ModeId; name: string; on: boolean; role?: 'radio' | undefined; onclick: (el: HTMLElement) => void } = $props()
</script>

<button class="tile tap" class:on {role} aria-checked={role ? on : undefined} data-mode={id} onclick={(e) => onclick(e.currentTarget)}>
  <span class="art"><ModeArt {id} {on} /></span>
  <span class="name">{name}</span>
</button>

<style>
  .tile {
    display: flex; flex-direction: column; gap: 8px; width: 100%; aspect-ratio: 1; min-width: 0; padding: 12px 8px 10px;
    border-radius: 18px; background: var(--well); transition: transform 160ms var(--ease-out), background-color 200ms, box-shadow 200ms;
  }
  .tile.on { background: var(--accent-soft); box-shadow: 0 0 0 2.5px var(--accent); }
  .art { flex: 1; min-height: 0; }
  .name { font-size: var(--fs-sm); font-weight: 600; line-height: 1.4; }
  .on .name { color: var(--accent); }
</style>
