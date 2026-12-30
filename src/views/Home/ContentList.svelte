<script lang="ts">
  // "Nội dung" (collapsed): sections with counts; a tap opens Lướt đề at that section.
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'

  let { id, sections, onopen }: { id: string; sections: { index: number; title: string; n: number }[]; onopen?: () => void } = $props()
  let open = $state(false)
</script>

{#if sections.length}
  <div class="content">
    <Button variant="quiet" icon={open ? 'up' : 'down'} aria-expanded={open} onclick={() => (open = !open)}>Nội dung <span class="num">{sections.length}</span></Button>
    {#if open}
      <ul>
        {#each sections as s (s.index)}
          <li><button class="press" onclick={() => { onopen?.(); go(`/read/${id}/${s.index}`) }}><span class="t">{s.title}</span><span class="num n">{s.n}</span></button></li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}

<style>
  .content { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; justify-items: start; min-width: 0; }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); width: 100%; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  button { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; width: 100%; min-height: 44px; align-items: center; text-align: left; color: inherit; }
  .t { overflow-wrap: anywhere; }
  .n { color: var(--muted); font-size: var(--fs-sm); }
</style>
