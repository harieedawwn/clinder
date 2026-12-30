<script lang="ts">
  // What one bomb does, with its blast drawn around a sample pit.
  import { BOMBS, type BombId, type Clone, type Lv } from '../../core/dig/bombs'
  import { TIER_COL } from './gl/bombModels'
  import { ABOUT } from './info'
  import { shapeMap } from './shape'

  let { id, lv, last = null }: { id: BombId; lv: Lv; last?: Clone | null } = $props()
  const m = $derived(shapeMap(id, lv, last))
</script>

<div class="info" style:--tier={TIER_COL[BOMBS[id].tier]}>
  <span class="map" style:grid-template-columns="repeat({m.n}, minmax(0, 1fr))" aria-hidden="true">
    {#each m.cells as c, k (k)}<i class:pit={c === 1} class:hit={c === 2} class:at={k === m.at}></i>{/each}
  </span>
  <div class="text">
    <strong>{BOMBS[id].name}</strong>
    <span class="meta">Bậc {BOMBS[id].tier} · cấp {lv + 1}</span>
    <p>{ABOUT[id]}</p>
  </div>
</div>

<style>
  .info { display: flex; gap: 14px; align-items: center; min-width: 0; }
  .text { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; min-width: 0; flex: 1; }
  strong { font-weight: 600; overflow-wrap: anywhere; }
  .meta { font-size: var(--fs-sm); color: var(--muted); }
  p { font-size: var(--fs-sm); line-height: 1.5; overflow-wrap: anywhere; }
  .map { display: grid; gap: 1px; width: 88px; aspect-ratio: 1; flex: none; }
  .map i { border-radius: 1.5px; background: color-mix(in srgb, var(--ink) 10%, transparent); }
  .map .pit { background: color-mix(in srgb, var(--ink) 30%, transparent); }
  .map .hit { background: var(--tier); }
  .map .at { background: var(--ink); }
</style>
