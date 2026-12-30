<script lang="ts">
  // What this run carries: the mine and lối chơi, the cổ vật held and the việc phụ. A tap says what each does.
  import { BIOMES, type BiomeId } from '../../core/dig/biomes'
  import { CONTRACTS, type Contract } from '../../core/dig/contracts'
  import { DEPTH } from '../../core/dig/depth'
  import { RELICS, type RelicId } from '../../core/dig/relics'
  import { STYLES, type StyleId } from '../../core/dig/styles'
  import type { Pictures } from './pictures'

  let { biome, style, depth, relics, contract, art }: {
    biome: BiomeId
    style: StyleId | null
    depth: number
    relics: readonly RelicId[]
    contract: Contract | null
    art: Pictures
  } = $props()

  let open = $state<'mine' | RelicId | null>(null)
  const toggle = (key: 'mine' | RelicId) => (open = open === key ? null : key)
  const done = $derived(contract?.done ?? false)
</script>

<div class="chips">
  <button class="mine" aria-expanded={open === 'mine'} onclick={() => toggle('mine')}>{BIOMES[biome].name}{style ? `, ${STYLES[style].name}` : ''}{depth ? `, sâu ${depth}` : ''}</button>
  {#each relics as id (id)}
    <button class="relic" aria-label={RELICS[id].name} aria-expanded={open === id} onclick={() => toggle(id)}><img src={art.relic(id)} alt="" width="34" height="34" draggable="false" /></button>
  {/each}
  {#if contract}
    <span class="goal" class:done>{CONTRACTS[contract.id].name}<b>{done ? 'xong' : CONTRACTS[contract.id].goal > 1 ? `${contract.have}/${CONTRACTS[contract.id].goal}` : ''}</b></span>
  {/if}
</div>
{#if open}
  <div class="tip">
    {#if open === 'mine'}
      <p><strong>{BIOMES[biome].name}.</strong> {BIOMES[biome].twist}</p>
      {#if style}<p><strong>{STYLES[style].name}.</strong> {STYLES[style].about}</p>{/if}
      {#each DEPTH.slice(0, depth) as rule (rule.about)}<p>{rule.about}</p>{/each}
    {:else}
      <p><strong>{RELICS[open].name}.</strong> {RELICS[open].about}</p>
    {/if}
  </div>
{/if}

<style>
  .chips { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; min-width: 0; pointer-events: none; }
  .chips > * { pointer-events: auto; }
  .mine { min-width: 0; max-width: 100%; min-height: 34px; padding: 0 10px; border-radius: 99px; background: var(--raised); color: var(--ink); font-size: var(--fs-sm); line-height: 1.4; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .relic { width: 36px; height: 36px; border-radius: 10px; background: var(--raised); display: grid; place-items: center; position: relative; }
  .relic::before { content: ''; position: absolute; inset: -4px; }
  .relic[aria-expanded='true'], .mine[aria-expanded='true'] { outline: 2px solid var(--accent); }
  .goal { display: inline-flex; align-items: baseline; gap: 6px; min-width: 0; font-size: var(--fs-sm); line-height: 1.4; color: var(--muted); overflow-wrap: anywhere; }
  .goal b { color: var(--ink); font-weight: 600; font-variant-numeric: tabular-nums; }
  .goal.done b { color: var(--accent); }
  .tip { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 10px 12px; border-radius: var(--r-ctl); background: var(--raised); border: 1px solid var(--line); font-size: var(--fs-sm); line-height: 1.5; max-height: 40dvh; overflow: auto; pointer-events: auto; min-width: 0; }
  .tip strong { font-weight: 600; }
</style>
