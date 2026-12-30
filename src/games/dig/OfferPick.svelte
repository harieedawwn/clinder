<script lang="ts">
  // Pick one of three bombs. With a full hand the next tap says which one it replaces.
  import { BOMBS, type BombId, type Clone, type Lv } from '../../core/dig/bombs'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'
  import { TIER_COL } from './gl/bombModels'
  import { shapeMap } from './shape'

  let { choices, inv, slots, last, level, art, onpick, onskip, rerolls = 0, onreroll }: {
    choices: BombId[]
    inv: BombId[]
    slots: number
    last: Clone | null
    level: (id: BombId) => Lv
    art: (id: BombId) => string
    onpick: (i: number, replace?: number) => void
    onskip: () => void
    rerolls?: number
    onreroll?: () => void
  } = $props()

  let swap = $state(-1)
  const full = $derived(inv.length >= slots)

  function take(i: number) {
    play('select')
    if (full) swap = i
    else onpick(i)
  }
</script>

<div class="offer" role="dialog" aria-label="Chọn một quả bom">
  <h2>{swap < 0 ? 'Chọn một quả bom' : `Đổi ${BOMBS[choices[swap]].name} với quả nào?`}</h2><!-- slop-ok: counter word for a bomb -->
  {#if swap < 0}
    <div class="cards">
      {#each choices as id, i (id)}
        {@const m = shapeMap(id, level(id), last)}
        <button class="card" style:--tier={TIER_COL[BOMBS[id].tier]} onclick={() => take(i)}>
          <img src={art(id)} alt="" width="84" height="84" draggable="false" />
          <strong>{BOMBS[id].name}</strong>
          <span class="map" style:grid-template-columns="repeat({m.n}, minmax(0, 1fr))" aria-hidden="true">
            {#each m.cells as c, k (k)}<i class:pit={c === 1} class:hit={c === 2} class:at={k === m.at}></i>{/each}
          </span>
        </button>
      {/each}
    </div>
    <div class="more">
      {#if rerolls}<Button onclick={() => onreroll?.()}>Đổi 3 quả khác ({rerolls})</Button>{/if}
      <Button variant="quiet" onclick={onskip}>Lấy 2 xu thay bom</Button><!-- slop-ok: game verb -->
    </div>
  {:else}
    <div class="hand">
      {#each inv as id, k (k)}
        <button class="card small" onclick={() => { const i = swap; swap = -1; onpick(i, k) }}>
          <img src={art(id)} alt="" width="60" height="60" draggable="false" />
          <strong>{BOMBS[id].name}</strong>
        </button>
      {/each}
    </div>
    <Button variant="quiet" onclick={() => (swap = -1)}>Quay lại</Button><!-- slop-ok: game verb -->
  {/if}
</div>

<style>
  .offer {
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 14px; align-content: center;
    width: min(100%, 520px); margin: auto; padding: 16px 12px; min-width: 0;
  }
  h2 { font-size: var(--fs-xl); font-weight: 600; text-align: center; text-wrap: balance; }
  .cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; width: 100%; }
  .more { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; min-width: 0; }
  .hand { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .card {
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 8px; min-width: 0;
    padding: 12px 6px; border-radius: var(--r-card); background: var(--raised); border: 1px solid var(--line); color: var(--ink);
    transition: transform 160ms var(--ease-out);
    animation: rise 260ms var(--ease-out) backwards;
  }
  .card:nth-child(2) { animation-delay: 50ms; }
  .card:nth-child(3) { animation-delay: 100ms; }
  .card:active { transform: scale(0.97); }
  @media (hover: hover) { .card:hover { transform: translateY(-3px); } }
  .small { width: 104px; }
  strong { font-size: var(--fs-sm); font-weight: 600; line-height: 1.35; min-height: 2.7em; display: grid; place-items: center; text-align: center; overflow-wrap: anywhere; min-width: 0; }
  .map { display: grid; gap: 1px; width: 66px; aspect-ratio: 1; }
  .map i { border-radius: 1.5px; background: color-mix(in srgb, var(--ink) 10%, transparent); }
  .map .pit { background: color-mix(in srgb, var(--ink) 30%, transparent); }
  .map .hit { background: var(--tier); }
  .map .at { background: var(--ink); }
  @keyframes rise { from { opacity: 0; transform: translateY(14px); } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
  :global([data-motion='reduce']) .card { animation: none; }
</style>
