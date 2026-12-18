<script lang="ts">
  // Score that rolls each digit to its new value (250 ms, tabular figures). Dots group thousands (vi-VN).
  let { value }: { value: number } = $props()
  const chars = $derived([...Math.max(0, Math.round(value)).toLocaleString('vi-VN')])
</script>

<span class="odo" aria-label={value.toLocaleString('vi-VN')} role="img">
  {#each chars as ch, i (chars.length - i)}
    {#if ch >= '0' && ch <= '9'}
      <span class="col" aria-hidden="true"><span class="reel" style:transform="translateY({-Number(ch) * 10}%)">{#each Array(10) as _, d}<span>{d}</span>{/each}</span></span>
    {:else}
      <span aria-hidden="true">{ch}</span>
    {/if}
  {/each}
</span>

<style>
  .odo {
    display: inline-flex;
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    min-width: 0;
  }
  .col {
    display: inline-block;
    height: 1.15em;
    overflow: hidden;
  }
  .reel {
    display: flex;
    flex-direction: column;
    transition: transform 250ms var(--ease-out);
  }
  .reel span {
    height: 1.15em;
  }
  :global([data-motion='reduce']) .reel {
    transition: none;
  }
</style>
