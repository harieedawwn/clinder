<script lang="ts">
  // Every bomb met so far, with a turntable and its best blast.
  import { BOMB_LIST, type BombId, type Lv } from '../../core/dig/bombs'
  import type { Records } from '../../core/dig/records'
  import Segmented from '../../ui/Segmented.svelte'
  import BombInfo from './BombInfo.svelte'
  import { TIER_COL } from './gl/bombModels'
  import type { Pictures } from './pictures'
  import Turntable from './Turntable.svelte'

  let { records, art, still }: { records: Records; art: Pictures; still: boolean } = $props()

  let open = $state<BombId | null>(null)
  let level = $state(1)
  const found = $derived(BOMB_LIST.filter((b) => records.bombs[b.id]).length)
  const turn = $derived.by(() => {
    const id = open
    const lv = (level - 1) as Lv
    return (px: number, yaw: number) => art.turnBomb(id!, lv, px, yaw)
  })
</script>

{#if open}
  <div class="detail">
    <Turntable {still} draw={turn} label="Hình quả bom đang xoay" />
    <Segmented bind:value={level} label="Cấp bom" options={[{ id: 1, name: 'Cấp 1' }, { id: 2, name: 'Cấp 2' }, { id: 3, name: 'Cấp 3' }]} />
    <BombInfo id={open} lv={(level - 1) as Lv} />
    <p class="meta">Đã dùng {records.bombs[open]?.uses ?? 0} lần, vụ nổ lớn nhất phá {records.bombs[open]?.best ?? 0} ô</p>
  </div>
{/if}

<h3>Đã gặp <span>{found}/{BOMB_LIST.length}</span></h3>
<ul class="shelf">
  {#each BOMB_LIST as b (b.id)}
    <li>
      {#if records.bombs[b.id]}
        <button style:--tier={TIER_COL[b.tier]} aria-pressed={open === b.id} onclick={() => { open = b.id; level = 1 }}>
          <img src={art.bomb(b.id, 0)} alt="" width="56" height="56" />
          <span>{b.name}</span>
        </button>
      {:else}
        <span class="unknown" style:--tier={TIER_COL[b.tier]}><b aria-hidden="true">?</b><span>Bậc {b.tier}</span></span>
      {/if}
    </li>
  {/each}
</ul>
