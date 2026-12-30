<!-- "Tùy chọn" of the start panel: question order, option order, kinds, sections (their own sheet), count. -->
<script lang="ts">
  import type { Kind } from '../../core/types'
  import Button from '../../ui/Button.svelte'
  import Chip from '../../ui/Chip.svelte'
  import Segmented from '../../ui/Segmented.svelte'
  import Sheet from '../../ui/Sheet.svelte'
  import Switch from '../../ui/Switch.svelte'
  import { KIND_NAME } from '../Editor/summary'
  import type { StartPrefs } from './startPrefs'

  let { opt = $bindable(), kinds, sections, pool }: {
    opt: StartPrefs
    kinds: { kind: Kind; n: number }[]
    sections: { id: string; title: string; n: number }[]
    /** Items left after kind + section filters. */
    pool: number
  } = $props()

  const COUNTS = [10, 20, 30, 40]
  let parts = $state(false)
  const counts = $derived(COUNTS.filter((c) => c < pool))
  const countOptions = $derived([...counts.map((c) => ({ id: c, name: `${c}` })), { id: 0, name: 'Tất cả' }])
  const chosen = $derived(sections.filter((s) => opt.sections.includes(s.id)))
  /** No pick means every part. */
  const partLabel = $derived(!chosen.length || chosen.length === sections.length ? 'Tất cả phần' : chosen.length === 1 ? chosen[0].title : `${chosen.length} phần`)

  function toggle<T>(list: T[], v: T): T[] {
    return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  }
</script>

<div class="opts">
  <div class="group">
    {#if sections.length > 1}
      <button class="parts" aria-haspopup="dialog" onclick={() => (parts = true)}><span>{partLabel}</span><span class="num">{pool} câu</span></button>
    {/if}
    <Switch bind:checked={opt.shuffle} label="Xáo thứ tự câu hỏi" />
    <Switch bind:checked={opt.mixOptions} label="Xáo đáp án" />
  </div>
  {#if kinds.length > 1}
    <section>
      <h3>Dạng câu hỏi</h3>
      <div class="chips">
        {#each kinds as k (k.kind)}
          <Chip on={opt.kinds.includes(k.kind)} onclick={() => (opt.kinds = toggle(opt.kinds, k.kind))}>{KIND_NAME[k.kind]} · <span class="num">{k.n}</span></Chip>
        {/each}
      </div>
    </section>
  {/if}
  {#if counts.length}
    <section>
      <h3>Số câu</h3>
      <Segmented bind:value={() => (opt.count >= pool || !counts.includes(opt.count) ? 0 : opt.count), (v) => (opt.count = v)} options={countOptions} label="Số câu" />
    </section>
  {/if}
</div>

{#if sections.length > 1}
  <Sheet bind:open={parts} title="Phần">
    <div class="list">
      {#each sections as s (s.id)}
        <Switch bind:checked={() => !opt.sections.length || opt.sections.includes(s.id), () => {
          const all = sections.map((x) => x.id)
          const next = toggle(opt.sections.length ? opt.sections : all, s.id)
          opt.sections = next.length === all.length ? [] : next.length ? next : opt.sections
        }} label="{s.title} · {s.n}" />
      {/each}
      <Button variant="primary" onclick={() => (parts = false)}>Xong</Button>
    </div>
  </Sheet>
{/if}

<style>
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .group { display: grid; grid-template-columns: minmax(0, 1fr); padding: 2px 16px; border-radius: 18px; background: var(--well); }
  .parts { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; text-align: left; font-weight: 600; }
  .parts span:first-child { min-width: 0; overflow-wrap: anywhere; }
  .parts .num { flex: none; font-size: var(--fs-sm); font-weight: 500; color: var(--muted); }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0; margin-top: 4px; }
  h3 { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
  .list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
</style>
