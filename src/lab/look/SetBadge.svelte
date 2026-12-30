<script lang="ts">
  import type { DemoSet } from './demo'
  import Ic from './Ic.svelte'
  let { set }: { set: DemoSet } = $props()
</script>

<span class="badge" data-fly="icon" style:background={set.tone}><Ic name={set.icon} size={26} /></span>

<style>
  .badge { display: grid; flex: none; place-items: center; width: 48px; height: 48px; border-radius: 14px; color: #fff; }
  :global([data-theme='dem']) .badge { color: var(--bg); }
</style>
