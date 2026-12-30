<!-- Answer-key rows (Key, Lướt đề, print): a correct row is filled like an answer sheet — soft tint, letter bubble, solid check. -->
<script lang="ts">
  import type { Item } from '../core/types'
  import Rich from '../render/Rich.svelte'
  import Icon from './Icon.svelte'
  import type { KeyRow } from '../views/Key/key'

  let { kind, rows }: { kind: Item['kind']; rows: KeyRow[] } = $props()
  const letters = $derived(kind === 'mcq' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : kind === 'tf' ? 'abcdefghijklmnopqrstuvwxyz' : '')
</script>

<ul class="rows">
  {#each rows as r, i (i)}
    <li class:good={r.good} class:mark={r.good}>
      {#if letters}<span class="bubble" aria-hidden="true">{letters[i]}</span>{/if}
      <span class="text"><Rich inline src={r.text} /></span>
      {#if r.good}<span class="ok"><Icon name="done" /><span class="sr-only">Đáp án đúng</span></span>{/if}
    </li>
  {/each}
</ul>

<style>
  .rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; list-style: none; margin: 8px 0 0; padding: 0; }
  li { display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 44px; padding: 6px 12px; border-radius: var(--r-ctl); }
  .bubble { display: grid; flex: none; place-items: center; width: 28px; height: 28px; border-radius: 50%; font-size: var(--fs-sm); font-weight: 600; color: var(--muted); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--muted) 55%, transparent); }
  .text { flex: 1; min-width: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .good { background: var(--good-soft); font-weight: 600; }
  .good .bubble { background: var(--good); color: var(--surface); box-shadow: none; }
  .ok { flex: none; color: var(--good); }

  @media print {
    li { min-height: 0; padding: 2px 8px; background: none; }
    .good { font-weight: 700; outline: 1.5px solid #000; outline-offset: -1px; }
    /* Black and white: a tick that survives without backgrounds or colour. */
    li.good::before { content: '✓'; }
    .ok { display: none; }
    .good .bubble { background: none; color: #000; box-shadow: inset 0 0 0 1.5px #000; }
  }
</style>
