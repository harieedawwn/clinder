<script lang="ts">
  // Sổ mỏ: the bombs, cổ vật, mines and fossils met so far, and the personal bests.
  import type { Records } from '../../core/dig/records'
  import Segmented from '../../ui/Segmented.svelte'
  import BookBombs from './BookBombs.svelte'
  import BookFinds from './BookFinds.svelte'
  import BookMines from './BookMines.svelte'
  import type { Pictures } from './pictures'

  let { records, art, still }: { records: Records; art: Pictures; still: boolean } = $props()

  const TABS = [{ id: 'bomb', name: 'Bom' }, { id: 'relic', name: 'Cổ vật' }, { id: 'mine', name: 'Mỏ' }, { id: 'fossil', name: 'Hóa thạch' }] as const
  let tab = $state<(typeof TABS)[number]['id']>('bomb')

  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
</script>

<div class="book">
  <dl>
    <div><dt>Điểm cao nhất</dt><dd>{records.bestScore}</dd></div>
    <div><dt>Hố rộng nhất</dt><dd>{records.biggestPit} ô</dd></div>
    <div><dt>Phá đảo nhanh nhất</dt><dd>{records.fastestMs === null ? 'chưa có' : clock(records.fastestMs)}</dd></div>
  </dl>
  <Segmented bind:value={tab} label="Mục trong sổ" options={TABS} />

  {#if tab === 'bomb'}<BookBombs {records} {art} {still} />
  {:else if tab === 'mine'}<BookMines {records} {art} />
  {:else}{#key tab}<BookFinds kind={tab} {records} {art} {still} />{/key}{/if}
</div>

<style>
  .book { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; min-width: 0; }
  dl { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  dt { font-size: var(--fs-sm); color: var(--muted); }
  dd { margin: 0; font-size: var(--fs-lg); font-weight: 600; font-variant-numeric: tabular-nums; }
  .book :global(.detail) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; }
  .book :global(.meta) { font-size: var(--fs-sm); color: var(--muted); }
  .book :global(h3) { font-size: var(--fs-sm); font-weight: 600; }
  .book :global(h3 span) { color: var(--muted); font-variant-numeric: tabular-nums; }
  .book :global(.shelf) { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; list-style: none; margin: 0; padding: 0; }
  .book :global(.shelf li) { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .book :global(.shelf button), .book :global(.shelf .unknown) {
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: center; gap: 4px; min-width: 0; min-height: 100px; padding: 8px 4px;
    border-radius: var(--r-ctl); border: 1px solid var(--line); border-bottom: 3px solid var(--tier); background: var(--raised); color: var(--ink);
    font-size: var(--fs-sm); line-height: 1.35; text-align: center; overflow-wrap: anywhere;
  }
  .book :global(.shelf button[aria-pressed='true']) { border-color: var(--tier); }
  .book :global(.shelf .unknown) { color: var(--muted); background: transparent; }
  .book :global(.shelf .unknown b) { font-size: var(--fs-xl); }
</style>
