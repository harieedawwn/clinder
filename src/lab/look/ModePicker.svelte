<script lang="ts">
  // Mode picker on glass: tiles with previews, big switches, one "Tất cả phần" control with its own sheet.
  import BigSwitch from './BigSwitch.svelte'
  import type { DemoSet } from './demo'
  import { PARTS } from './demo'
  import GlassSheet from './GlassSheet.svelte'
  import Ic from './Ic.svelte'
  import { MODES, type ModeId } from './modes'
  import ModeTile from './ModeTile.svelte'
  import Seg from './Seg.svelte'
  import SetBadge from './SetBadge.svelte'

  let { columns, onstart }: { columns: 'two' | 'three'; onstart: (tile: HTMLElement, mode: ModeId, after: () => void) => void } = $props()

  let set = $state<DemoSet | null>(null)
  let sheet: GlassSheet
  let partSheet: GlassSheet
  let grid = $state<HTMLElement>()
  let mode = $state<ModeId>('practice')
  let shuffle = $state(true)
  let mix = $state(false)
  let count = $state('20')
  let parts = $state(PARTS.map(() => true))

  const chosen = $derived(parts.filter(Boolean).length)
  const pool = $derived(PARTS.reduce((n, p, i) => n + (parts[i] ? p.n : 0), 0))
  const partLabel = $derived(chosen === PARTS.length ? 'Tất cả phần' : chosen === 1 ? PARTS[parts.indexOf(true)].title : `${chosen} phần`)

  export function open(s: DemoSet, from: HTMLElement) {
    set = s
    void sheet.open(from)
  }

  function start() {
    const tile = grid?.querySelector<HTMLElement>(`[data-mode='${mode}']`)
    if (tile) onstart(tile, mode, () => sheet.drop())
  }
</script>

<GlassSheet bind:this={sheet} title={set?.title ?? ''}>
  {#snippet icon()}{#if set}<SetBadge {set} />{/if}{/snippet}
  <div class="modes" class:three={columns === 'three'} role="radiogroup" aria-label="Chọn cách học" bind:this={grid}>
    {#each MODES as m (m.id)}<ModeTile id={m.id} name={m.name} on={mode === m.id} onclick={() => (mode = m.id)} />{/each}
  </div>
  <div class="opts">
    <div class="group">
      <button class="parts" onclick={(e) => void partSheet.open(e.currentTarget)}>
        <span class="part" data-fly="title">{partLabel}</span><span class="num">{pool} câu</span><Ic name="caret-down" size={16} />
      </button>
      <BigSwitch bind:checked={shuffle} label="Xáo thứ tự câu hỏi" />
      <BigSwitch bind:checked={mix} label="Xáo đáp án" />
    </div>
    <Seg bind:value={count} label="Số câu" options={[{ id: '10', name: '10 câu' }, { id: '20', name: '20 câu' }, { id: '40', name: '40 câu' }, { id: 'all', name: 'Tất cả' }]} />
  </div>
  {#snippet foot()}<button class="look-btn main tap start" disabled={!pool} onclick={start}><Ic name="play" size={20} />Bắt đầu</button>{/snippet}
</GlassSheet>

<GlassSheet bind:this={partSheet} title="Phần">
  <div class="list">
    {#each PARTS as p, i (p.title)}
      <button class="row" class:on={parts[i]} role="checkbox" aria-checked={parts[i]} onclick={() => (parts[i] = !parts[i])}>
        <span class="box"><Ic name="check-fat" size={14} /></span><span class="part">{p.title}</span><span class="num">{p.n}</span>
      </button>
    {/each}
  </div>
  {#snippet foot()}
    <div class="two">
      <button class="look-btn tap" onclick={() => (parts = PARTS.map(() => chosen !== PARTS.length))}>{chosen === PARTS.length ? 'Bỏ chọn hết' : 'Chọn hết'}</button>
      <button class="look-btn main tap" onclick={() => partSheet.close()}>Xong</button>
    </div>
  {/snippet}
</GlassSheet>

<style>
  .modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .modes:not(.three) :global(.tile) { aspect-ratio: 5 / 4; }
  .modes.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin-top: 16px; }
  .group { border-radius: 18px; background: var(--well); overflow: hidden; }
  .parts { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 18px 8px 16px; border-radius: 18px; text-align: left; font-weight: 600; }
  .part { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.4; }
  .num { flex: none; font-weight: 500; font-size: var(--fs-sm); color: var(--muted); }
  .start { width: 100%; min-height: 56px; }
  .list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .row { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 16px 8px 12px; border-radius: 16px; background: var(--well); text-align: left; transition: background-color 200ms; }
  .row.on { background: var(--accent-soft); }
  .box { display: grid; flex: none; place-items: center; width: 28px; height: 28px; border-radius: 9px; box-shadow: inset 0 0 0 2px var(--muted); color: transparent; transition: background-color 160ms; }
  .on .box { background: var(--accent); box-shadow: none; color: var(--on-accent); }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
</style>
