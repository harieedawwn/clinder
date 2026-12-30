<script lang="ts">
  import Rich from '../render/Rich.svelte'
  import { optionOrder } from '../core/attempt'
  import type { McqItem } from '../core/types'
  import { ink } from '../lib/ink'
  import { play } from '../lib/sound'
  import Icon from '../ui/Icon.svelte'
  import { LETTERS, type KindProps } from './registry'

  let { item, answer, onanswer, seed, mixOptions = true, locked, reveal }: KindProps<McqItem> = $props()

  const order = $derived(optionOrder(item, seed, mixOptions))
  const picks = $derived(answer?.kind === 'mcq' ? answer.picks : [])

  function toggle(i: number) {
    if (locked) return
    const on = picks.includes(i)
    let next: number[]
    if (item.multi) next = on ? picks.filter((p) => p !== i) : [...picks, i].sort((a, b) => a - b)
    else if (on) return
    else next = [i]
    play(on ? 'deselect' : 'select')
    onanswer({ kind: 'mcq', picks: next })
  }

  export function choose(n: number) {
    const i = order[n - 1]
    if (i !== undefined) toggle(i)
  }
</script>

{#if item.multi}<p class="multi">Chọn nhiều đáp án</p>{/if}
<div class="opts" role={item.multi ? 'group' : 'radiogroup'}>
  {#each order as oi, d (oi)}
    {@const opt = item.options[oi]}
    {@const sel = picks.includes(oi)}
    {@const bad = reveal && sel && !opt.correct}
    <button
      class="opt"
      class:sel
      class:good={reveal && opt.correct}
      class:bad
      class:shake={bad}
      role={item.multi ? 'checkbox' : 'radio'}
      aria-checked={sel}
      aria-disabled={locked}
      onclick={() => toggle(oi)}
      use:ink
    >
      <span class="key" class:box={item.multi}>{LETTERS[d]}</span>
      <span class="text"><span class="strike" class:on={reveal && bad}><Rich inline src={opt.text} /></span></span>
      {#if reveal && opt.correct}<span class="ok"><Icon name="done" /></span>{:else if bad}<span class="no"><Icon name="wrong" /></span>{/if}
    </button>
  {/each}
</div>

<style>
  .multi { font-size: var(--fs-sm); color: var(--muted); }
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .opt {
    position: relative; isolation: isolate; display: flex; align-items: flex-start; gap: 12px; width: 100%; min-height: 52px; padding: 14px 12px;
    text-align: left; border-radius: var(--r-ctl); background: var(--well);
  }
  /* The answer's ink: spreads from the tap point and fills the whole row. */
  .opt::before {
    content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--accent-soft);
    clip-path: circle(0 at var(--px, 24px) var(--py, 50%));
  }
  .opt.sel::before, .opt.good::before { clip-path: circle(150% at var(--px, 24px) var(--py, 50%)); transition: clip-path 200ms var(--ease-out); }
  .opt.good::before { background: var(--good-soft); }
  .opt.bad::before { background: var(--bad-soft); }
  .opt[aria-disabled='true'] { cursor: default; }
  .key {
    flex: none; display: grid; place-items: center; width: 28px; height: 28px; margin-top: -3px; border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--muted) 55%, transparent); font-size: var(--fs-sm); font-weight: 600; color: var(--muted);
  }
  .key.box { border-radius: 9px; }
  .sel .key { background: var(--accent); box-shadow: none; color: var(--on-accent); }
  .good .key { box-shadow: inset 0 0 0 1.5px var(--good); color: var(--good); }
  .sel.good .key { background: var(--good); box-shadow: none; color: var(--surface); }
  .bad .key { background: var(--bad); box-shadow: none; color: var(--surface); }
  .text { flex: 1; min-width: 0; font-size: var(--fs-md); line-height: 1.45; overflow-wrap: anywhere; }
  .good .text { font-weight: 600; }
  .ok { flex: none; color: var(--good); }
  .no { flex: none; color: var(--bad); }
  @media (hover: hover) { .opt:not([aria-disabled='true']):hover .key { box-shadow: inset 0 0 0 1.5px var(--ink); } .opt.sel:hover .key { box-shadow: none; } }
</style>
