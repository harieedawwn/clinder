<script lang="ts">
  // Xưởng: spend coins on bomb levels, a bigger hand, rerolls and stronger charges. The board waits while it is open.
  import { BOMBS, type BombId } from '../../core/dig/bombs'
  import { RELICS } from '../../core/dig/relics'
  import { price, type Ware } from '../../core/dig/shop'
  import type { RunState } from '../../core/dig/types'
  import Button from '../../ui/Button.svelte'
  import type { Pictures } from './pictures'

  let { run, version, bombs, art, pics, onbuy }: {
    run: RunState
    /** Bumped by the owner after every purchase: the run is mutated in place. */
    version: number
    /** Types worth upgrading: in hand first, then those met before. */
    bombs: BombId[]
    art: (id: BombId) => string
    pics: Pictures
    onbuy: (what: Ware, type?: BombId) => void
  } = $props()

  const wares = [
    { what: 'slot', name: 'Thêm một ô bom', note: () => `${run.slots} ô` },
    { what: 'reroll', name: 'Lượt đổi bom', note: () => `đang có ${run.rerolls}` },
    { what: 'boost', name: 'Sạc khỏe', note: () => `thêm 20% năng lượng mỗi cấp, đang cấp ${run.boost}/3` },
  ] as const

  const rows = $derived.by(() => {
    void version
    return {
      coins: run.coins,
      relic: run.shelf && price(run, 'relic') !== null ? { ...RELICS[run.shelf], cost: price(run, 'relic')! } : null,
      wares: wares.map((w) => ({ ...w, text: w.note(), cost: price(run, w.what) })),
      bombs: bombs.map((id) => ({ id, level: run.levels[id] ?? 1, cost: price(run, 'level', id) })),
    }
  })
</script>

<div class="shop">
  <p class="purse">Đang có <b>{rows.coins}</b> xu</p>
  <ul>
    {#each rows.wares as w (w.what)}
      <li>
        <span class="text"><strong>{w.name}</strong><span>{w.text}</span></span>
        {#if w.cost === null}<span class="max">Tối đa</span>
        {:else}<Button disabled={rows.coins < w.cost} onclick={() => onbuy(w.what)}>{w.cost} xu</Button>{/if}
      </li>
    {/each}
  </ul>
  {#if rows.relic}
    <h3>Cổ vật đang bày</h3>
    <ul>
      <li>
        <img src={pics.relic(rows.relic.id)} alt="" width="52" height="52" />
        <span class="text"><strong>{rows.relic.name}</strong><span>{rows.relic.about}</span></span>
        <Button disabled={rows.coins < rows.relic.cost} onclick={() => onbuy('relic')}>{rows.relic.cost} xu</Button>
      </li>
    </ul>
  {/if}
  <h3>Nâng cấp bom</h3>
  <ul>
    {#each rows.bombs as b (b.id)}
      <li>
        <img src={art(b.id)} alt="" width="52" height="52" />
        <span class="text"><strong>{BOMBS[b.id].name}</strong><span>Cấp {b.level}{b.level === 2 ? ' · cấp 3 đổi hình và hiệu ứng' : ''}</span></span>
        {#if b.cost === null}<span class="max">Tối đa</span>
        {:else}<Button disabled={rows.coins < b.cost} onclick={() => onbuy('level', b.id)}>{b.cost} xu</Button>{/if}
      </li>
    {:else}
      <li><span class="text"><span>Chưa có bom nào. Trả lời câu hỏi để nhận bom.</span></span></li>
    {/each}
  </ul>
</div>

<style>
  .shop { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; min-width: 0; }
  .purse { font-variant-numeric: tabular-nums; }
  h3 { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 12px; min-width: 0; padding: 10px 0; border-bottom: 1px solid var(--hair); }
  .text { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1; min-width: 0; }
  .text span { font-size: var(--fs-sm); color: var(--muted); overflow-wrap: anywhere; }
  .max { font-size: var(--fs-sm); color: var(--muted); }
</style>
