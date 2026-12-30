<script lang="ts">
  import type { Snippet } from 'svelte'
  let { name, on, onclick, children }: { name: string; on: boolean; onclick: () => void; children: Snippet } = $props()
</script>

<button class="pick tap" class:on role="radio" aria-checked={on} {onclick}>
  <span class="view">{@render children()}</span>
  <span class="name">{name}</span>
</button>

<style>
  .pick { display: flex; flex-direction: column; min-width: 0; padding: 6px; border-radius: 22px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair); text-align: left; transition: transform 160ms var(--ease-out), background-color 200ms, box-shadow 200ms; }
  .pick.on { background: var(--accent-soft); box-shadow: 0 0 0 2.5px var(--accent); }
  .view { display: block; flex: 1; min-width: 0; overflow: hidden; border-radius: 16px; }
  .name { padding: 10px 8px 6px; font-size: var(--fs-sm); font-weight: 600; line-height: 1.4; }
  .on .name { color: var(--accent); }
</style>
