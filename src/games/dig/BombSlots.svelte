<script lang="ts">
  // Bombs in hand. Press one and drag it into the pit.
  import { BOMBS, type BombId } from '../../core/dig/bombs'

  let { inv, slots, carrying, disabled, art, level, ondrag }: {
    inv: BombId[]
    slots: number
    /** Index being dragged, −1 when none. */
    carrying: number
    disabled: boolean
    art: (id: BombId) => string
    level: (id: BombId) => number
    ondrag: (index: number, e: PointerEvent) => void
  } = $props()
</script>

<div class="slots" role="group" aria-label="Bom đang có">
  {#each { length: slots }, k (k)}
    {#if inv[k]}
      <button
        class="slot"
        class:away={carrying === k}
        {disabled}
        aria-label="{BOMBS[inv[k]].name}, kéo vào hố"
        onpointerdown={(e) => { e.currentTarget.releasePointerCapture?.(e.pointerId); ondrag(k, e) }}
      >
        <img src={art(inv[k])} alt="" width="46" height="46" draggable="false" />
        {#if level(inv[k]) > 0}<span class="pips" aria-label="cấp {level(inv[k]) + 1}">{#each { length: level(inv[k]) + 1 }, n (n)}<i></i>{/each}</span>{/if}
      </button>
    {:else}
      <span class="slot empty"></span>
    {/if}
  {/each}
</div>

<style>
  .slots { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .slot {
    display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; width: 50px; height: 50px; padding: 0; border-radius: var(--r-ctl);
    background: var(--raised); border: 1px solid var(--line); touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
    transition: transform 120ms var(--ease-out);
  }
  .slot:not(:disabled):active { transform: scale(0.95); }
  .slot { position: relative; }
  .pips { position: absolute; bottom: 3px; left: 0; right: 0; display: flex; justify-content: center; gap: 2px; pointer-events: none; }
  .pips i { width: 5px; height: 5px; border-radius: 50%; background: #f6c044; box-shadow: 0 0 0 1px #2c1a06; }
  .slot img { pointer-events: none; transition: opacity 120ms; }
  .away img { opacity: 0; }
  .empty { background: color-mix(in srgb, var(--ink) 6%, transparent); border-color: transparent; }
</style>
