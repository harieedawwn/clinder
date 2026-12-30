<script lang="ts">
  // The mines and how deep each Độ sâu has been taken.
  import { BIOME_IDS, BIOMES } from '../../core/dig/biomes'
  import { DEPTH } from '../../core/dig/depth'
  import type { Records } from '../../core/dig/records'
  import type { Pictures } from './pictures'

  let { records, art }: { records: Records; art: Pictures } = $props()

  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
  const depths = $derived(Object.keys(records.depths).map(Number).sort((a, b) => a - b))
</script>

<ul class="mines">
  {#each BIOME_IDS as id (id)}
    <li>
      <img src={art.mine(id)} alt="" width="84" height="84" class:dim={!records.biomes[id]} />
      <span><strong>{BIOMES[id].name}</strong><span>{BIOMES[id].twist}</span><span class="times">{records.biomes[id] ? `Đã đào ${records.biomes[id]} ván` : 'Chưa đào'}</span></span>
    </li>
  {/each}
</ul>

<h3>Độ sâu <span>mở tới {records.unlocked}</span></h3>
{#if depths.length}
  <table>
    <thead><tr><th>Độ sâu</th><th>Điểm cao nhất</th><th>Phá đảo nhanh nhất</th></tr></thead>
    <tbody>
      {#each depths as d (d)}
        <tr><th scope="row" title={d ? DEPTH[d - 1].about : ''}>{d}</th><td>{records.depths[d]!.score}</td><td>{records.depths[d]!.fastestMs === null ? 'chưa có' : clock(records.depths[d]!.fastestMs!)}</td></tr>
      {/each}
    </tbody>
  </table>
{:else}
  <p class="meta">Chưa có kỷ lục nào.</p>
{/if}

<style>
  .mines { display: grid; grid-template-columns: minmax(0, 1fr); list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 12px; min-width: 0; padding: 8px 0; border-bottom: 1px solid var(--hair); }
  img { flex: none; width: 84px; height: 84px; }
  .dim { filter: grayscale(1) brightness(0.6); }
  li > span { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  li span span { font-size: var(--fs-sm); color: var(--muted); overflow-wrap: anywhere; }
  .times { font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; font-size: var(--fs-sm); font-variant-numeric: tabular-nums; }
  th, td { padding: 6px 4px; text-align: right; border-bottom: 1px solid var(--hair); }
  th:first-child { text-align: left; }
  thead th { color: var(--muted); font-weight: 500; }
</style>
