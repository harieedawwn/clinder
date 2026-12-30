<script lang="ts">
  // The cổ vật and fossils dug up so far; a tap turns one over.
  import type { Records } from '../../core/dig/records'
  import { RELIC_IDS, RELICS } from '../../core/dig/relics'
  import { FOSSIL_NAMES } from './gl/relicModels'
  import type { Pictures } from './pictures'
  import Turntable from './Turntable.svelte'

  let { kind, records, art, still }: { kind: 'relic' | 'fossil'; records: Records; art: Pictures; still: boolean } = $props()

  let open = $state<number | null>(null)

  const entries = $derived(
    kind === 'relic'
      ? RELIC_IDS.map((id) => ({ count: records.relics[id] ?? 0, name: RELICS[id].name, about: RELICS[id].about, img: () => art.relic(id), turn: (px: number, yaw: number) => art.turnRelic(id, px, yaw) }))
      : FOSSIL_NAMES.map((name, k) => ({ count: records.fossils[k], name, about: '', img: () => art.fossil(k), turn: (px: number, yaw: number) => art.turnFossil(k, px, yaw) })),
  )
  const found = $derived(entries.filter((e) => e.count).length)
  const shown = $derived(open !== null && entries[open]?.count ? entries[open] : null)
</script>

{#if shown}
  <div class="detail">
    <Turntable {still} draw={shown.turn} label="{shown.name} đang xoay" />
    <p><strong>{shown.name}.</strong> {shown.about}</p>
    <p class="meta">Đào được {shown.count} lần</p>
  </div>
{/if}

<h3>Đã đào được <span>{found}/{entries.length}</span></h3>
<ul class="shelf">
  {#each entries as e, k (e.name)}
    <li>
      {#if e.count}
        <button style:--tier="var(--accent)" aria-pressed={open === k} onclick={() => (open = k)}>
          <img src={e.img()} alt="" width="56" height="56" />
          <span>{e.name}</span>
        </button>
      {:else}
        <span class="unknown" style:--tier="var(--line)"><b aria-hidden="true">?</b><span>Chưa gặp</span></span>
      {/if}
    </li>
  {/each}
</ul>
