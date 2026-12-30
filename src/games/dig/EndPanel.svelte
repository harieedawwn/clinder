<script lang="ts">
  // Phá đảo, or out of moves: what the run did, and where to go next.
  import Button from '../../ui/Button.svelte'

  let { won, stats, onstay, ontest, onagain, onhome, lab, opened = 0 }: {
    won: boolean
    /** Độ sâu this win opened, or 0. */
    opened?: number
    stats: { label: string; value: number }[]
    lab: boolean
    onstay: () => void
    ontest: () => void
    onagain: () => void
    onhome: () => void
  } = $props()
</script>

<div class="end" role="dialog" aria-label={won ? 'Phá đảo' : 'Hết nước đi'}>
  <h2>{won ? 'Phá đảo' : 'Hết nước đi'}</h2>
  {#if opened}<p>Đã mở Độ sâu {opened}</p>{/if}
  <dl>
    {#each stats as s (s.label)}<div><dt>{s.label}</dt><dd>{s.value}</dd></div>{/each}
  </dl>
  <div class="go">
    {#if won}
      <Button variant="primary" onclick={onstay}>Chơi tiếp</Button><!-- slop-ok: game verb -->
      {#if !lab}<Button onclick={ontest}>Làm bài</Button>{/if}
    {:else}
      <Button variant="primary" onclick={onagain}>Ván mới</Button>
    {/if}
    <Button variant="quiet" onclick={onhome}>Thư viện</Button><!-- slop-ok: button variant -->
  </div>
</div>

<style>
  .end { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: min(100%, 420px); margin: 0 auto; padding: 16px 14px calc(16px + var(--safe-b)); min-width: 0; text-align: center; }
  h2 { font-size: var(--fs-xl); font-weight: 600; }
  p { color: var(--muted); }
  dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 0; }
  dl div { min-width: 0; padding: 8px; border-radius: var(--r-ctl); background: var(--raised); border: 1px solid var(--line); }
  dt { font-size: var(--fs-sm); color: var(--muted); }
  dd { margin: 0; font-size: var(--fs-xl); font-weight: 600; font-variant-numeric: tabular-nums; }
  .go { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
</style>
