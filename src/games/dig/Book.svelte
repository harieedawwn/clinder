<script lang="ts">
  // Sổ mỏ: every bomb met so far, with a turntable and its best blast, and the personal bests.
  import { BOMB_LIST, type BombId, type Lv } from '../../core/dig/bombs'
  import type { Records } from '../../core/dig/records'
  import Segmented from '../../ui/Segmented.svelte'
  import BombInfo from './BombInfo.svelte'
  import { TIER_COL } from './gl/bombModels'
  import Turntable from './Turntable.svelte'

  let { records, art, draw, still }: {
    records: Records
    art: (id: BombId) => string
    draw: (id: BombId, lv: Lv, px: number, yaw: number) => ImageData
    still: boolean
  } = $props()

  let open = $state<BombId | null>(null)
  let level = $state(1)
  const found = $derived(BOMB_LIST.filter((b) => records.bombs[b.id]).length)

  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
</script>

<div class="book">
  <dl>
    <div><dt>Điểm cao nhất</dt><dd>{records.bestScore}</dd></div>
    <div><dt>Hố rộng nhất</dt><dd>{records.biggestPit} ô</dd></div>
    <div><dt>Phá đảo nhanh nhất</dt><dd>{records.fastestMs === null ? 'chưa có' : clock(records.fastestMs)}</dd></div>
  </dl>

  {#if open}
    <div class="detail">
      <Turntable id={open} lv={(level - 1) as Lv} {still} {draw} />
      <Segmented bind:value={level} label="Cấp bom" options={[{ id: 1, name: 'Cấp 1' }, { id: 2, name: 'Cấp 2' }, { id: 3, name: 'Cấp 3' }]} />
      <BombInfo id={open} lv={(level - 1) as Lv} />
      <p class="meta">Đã dùng {records.bombs[open]?.uses ?? 0} lần · vụ nổ lớn nhất phá {records.bombs[open]?.best ?? 0} ô</p>
    </div>
  {/if}

  <h3>Bom <span>{found}/{BOMB_LIST.length}</span></h3>
  <ul>
    {#each BOMB_LIST as b (b.id)}
      <li>
        {#if records.bombs[b.id]}
          <button style:--tier={TIER_COL[b.tier]} aria-pressed={open === b.id} onclick={() => { open = b.id; level = 1 }}>
            <img src={art(b.id)} alt="" width="56" height="56" />
            <span>{b.name}</span>
          </button>
        {:else}
          <span class="unknown" style:--tier={TIER_COL[b.tier]}><b aria-hidden="true">?</b><span>Bậc {b.tier}</span></span>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  .book { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; min-width: 0; }
  dl { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  dt { font-size: var(--fs-sm); color: var(--muted); }
  dd { margin: 0; font-size: var(--fs-lg); font-weight: 600; font-variant-numeric: tabular-nums; }
  .detail { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; }
  .meta { font-size: var(--fs-sm); color: var(--muted); }
  h3 { font-size: var(--fs-sm); font-weight: 600; }
  h3 span { color: var(--muted); font-variant-numeric: tabular-nums; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  button, .unknown {
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: center; gap: 4px; min-width: 0; min-height: 100px; padding: 8px 4px;
    border-radius: var(--r-ctl); border: 1px solid var(--line); border-bottom: 3px solid var(--tier); background: var(--raised); color: var(--ink);
    font-size: var(--fs-sm); line-height: 1.35; text-align: center; overflow-wrap: anywhere;
  }
  button[aria-pressed='true'] { border-color: var(--tier); }
  .unknown { color: var(--muted); background: transparent; }
  .unknown b { font-size: var(--fs-xl); }
</style>
