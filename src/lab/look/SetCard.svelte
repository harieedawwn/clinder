<script lang="ts">
  import type { DemoSet } from './demo'
  import Ic from './Ic.svelte'
  import SetBadge from './SetBadge.svelte'
  let { set, onopen }: { set: DemoSet; onopen: (el: HTMLElement) => void } = $props()
</script>

<button class="card tap" onclick={(e) => onopen(e.currentTarget)}>
  <span class="top"><SetBadge {set} /><span class="subject">{set.subject}</span></span>
  <span class="title" data-fly="title">{set.title}</span>
  <span class="meta"><Ic name={set.meta.startsWith('Lần') ? 'repeat' : 'list-checks'} size={16} />{set.meta}</span>
</button>

<style>
  .card {
    display: flex; flex-direction: column; gap: 10px; width: 100%; height: 100%; min-width: 0; padding: 16px; text-align: left;
    border-radius: var(--r-card); background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair);
  }
  .top { display: flex; align-items: center; gap: 12px; }
  .subject { font-size: var(--fs-sm); color: var(--muted); }
  .title { font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
  .meta { display: flex; align-items: center; gap: 8px; margin-top: auto; font-size: var(--fs-sm); color: var(--muted); font-variant-numeric: tabular-nums; }
</style>
