<script lang="ts">
  // "Hết chỗ": offers Cứu bàn while a rescue is left, otherwise the final score with records.
  import Button from '../../ui/Button.svelte'

  let { score, best, chain, daily, beat, rescues, onrescue, onend, onagain, onback }: {
    score: number
    best: number
    chain: number
    /** Today's "Lượt ngày" best, when this was a daily run. */
    daily?: number
    beat: { best: boolean; chain: boolean; daily: boolean }
    /** Rescues left and answerable; 0 = final screen. */
    rescues: number
    onrescue: () => void
    onend: () => void
    onagain: () => void
    onback?: () => void
  } = $props()
  const fmt = (n: number) => n.toLocaleString('vi-VN')
</script>

<div class="card" role="dialog" aria-label="Hết chỗ">
  <strong>Hết chỗ</strong>
  <span class="final">{fmt(score)}</span>
  {#if rescues > 0}
    <span>Trả lời đúng để xóa vùng 3×3 đông nhất và chơi tiếp. Còn {rescues} lần Cứu bàn.</span>
    <div class="acts">
      <Button variant="primary" onclick={onrescue}>Cứu bàn</Button>
      <Button variant="quiet" onclick={onend}>Kết thúc</Button><!-- slop-ok: game end verb -->
    </div>
  {:else}
    <ul class="rec">
      <li class:hit={beat.best}>Điểm cao nhất {fmt(best)}{beat.best ? ' · kỷ lục mới' : ''}</li>
      <li class:hit={beat.chain}>Chuỗi dài nhất {fmt(chain)}{beat.chain ? ' · kỷ lục mới' : ''}</li>
      {#if daily !== undefined}<li class:hit={beat.daily}>Lượt ngày hôm nay {fmt(daily)}</li>{/if}
    </ul>
    <div class="acts">
      <Button variant="primary" onclick={onagain}>Chơi lại</Button><!-- slop-ok: game restart verb -->
      {#if onback}<Button variant="quiet" icon="back" onclick={onback}>Thư viện</Button>{/if}<!-- slop-ok: back to library -->
    </div>
  {/if}
</div>

<style>
  .card {
    position: absolute;
    left: 50%;
    top: 38%;
    translate: -50% -50%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    gap: 8px;
    width: min(88%, 340px);
    padding: 20px 24px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    background: var(--raised);
    color: var(--ink);
    box-shadow: var(--shadow-drag);
    text-align: center;
    animation: deal 180ms var(--ease-out);
  }
  strong { font-size: var(--fs-xl); font-weight: 600; }
  span { color: var(--muted); overflow-wrap: anywhere; min-width: 0; }
  .final { font-size: var(--fs-2xl); font-variant-numeric: tabular-nums; color: var(--ink); }
  .rec { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; color: var(--muted); font-size: var(--fs-sm); font-variant-numeric: tabular-nums; }
  .rec .hit { color: var(--ink); font-weight: 600; }
  .acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  @keyframes deal {
    from { transform: rotate(-3deg) scaleX(0); opacity: 0; }
    to { transform: rotate(0) scaleX(1); opacity: 1; }
  }
  :global([data-motion='reduce']) .card { animation: none; }
</style>
