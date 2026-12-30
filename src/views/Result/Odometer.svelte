<!-- A number that rolls into place like an odometer. -->
<script lang="ts">
  import { onMount } from 'svelte'
  let { text, label }: { text: string; label: string } = $props()
  let go = $state(false)
  onMount(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => (go = true)))
    return () => cancelAnimationFrame(id)
  })
</script>

<span class="num" class:go role="img" aria-label={label}>
  {#each text as ch, i (i)}
    {#if /\d/.test(ch)}
      <span class="wheel"><span class="reel" style:--to={10 + Number(ch)} style:--d="{i * 110}ms">{#each { length: 20 } as _, n (n)}<span>{n % 10}</span>{/each}</span></span>
    {:else}<span>{ch}</span>{/if}
  {/each}
</span>

<style>
  .num { display: inline-flex; align-items: baseline; line-height: 1.1; }
  .wheel { display: inline-block; height: 1.1em; overflow: hidden; }
  .reel { display: block; }
  .reel span { display: block; height: 1.1em; }
  .go .reel { transform: translateY(calc(var(--to) * -1.1em)); transition: transform 1100ms var(--d) cubic-bezier(0.16, 1, 0.3, 1); }
  :global([data-motion='reduce']) .go .reel { transition: none; }
</style>
