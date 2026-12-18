<script lang="ts">
  // Stage clear: three upgrade cards, one free pick. The question is optional and lifts the cards a rarity or rerolls them.
  import { RARITY_NAME, type Upgrade } from '../../core/blocks/upgrades'
  import Button from '../../ui/Button.svelte'

  let { cards, stage, canAsk, answered, used, onpick, onask, onraise, onreroll }: {
    cards: Upgrade[]
    stage: number
    /** The set has questions and none was used on this pick yet. */
    canAsk: boolean
    /** The answer was right: choose between raising and rerolling. */
    answered: boolean
    used: boolean
    onpick: (id: string) => void
    onask: () => void
    onraise: () => void
    onreroll: () => void
  } = $props()
</script>

<div class="pick" role="dialog" aria-label="Chọn nâng cấp">
  <p class="head">Qua chặng {stage}. Chọn một nâng cấp.</p>
  <ul>
    {#each cards as u, i (u.id)}
      <li style:animation-delay="{i * 60}ms" style:--tilt="{(i - 1) * 1.2}deg">
        <button type="button" class="card r{u.rarity}" onclick={() => onpick(u.id)}>
          <span class="top"><strong>{u.name}</strong><span class="rar">{RARITY_NAME[u.rarity]}</span></span>
          <span class="txt">{u.text}</span>
        </button>
      </li>
    {/each}
  </ul>
  <div class="acts">
    {#if answered}
      <Button icon="up" onclick={onraise}>Nâng bậc thẻ</Button>
      <Button icon="retry" onclick={onreroll}>Đổi ba thẻ khác</Button>
    {:else if canAsk && !used}
      <Button variant="quiet" icon="hint" onclick={onask}>Trả lời để nâng cấp</Button><!-- slop-ok: optional question action -->
    {/if}
  </div>
</div>

<style>
  .pick {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 10px;
    padding: 10px;
    overflow: auto;
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    min-width: 0;
  }
  .head { margin: 0; font-weight: 600; text-align: center; }
  ul {
    list-style: none;
    margin: 0 auto;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    width: min(100%, 420px);
  }
  li { animation: deal 180ms var(--ease-out) backwards; min-width: 0; }
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    width: 100%;
    min-height: 56px;
    padding: 10px 14px;
    text-align: left;
    font: inherit;
    color: var(--ink);
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    box-shadow: var(--shadow-drag);
    transition: transform 120ms var(--ease-out);
  }
  .card:active { transform: scale(0.98); }
  .card.r1 { border-color: var(--mark-strong); }
  .card.r2 { border: 2px solid var(--ink); }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; min-width: 0; }
  .rar { font-size: var(--fs-xs); color: var(--muted); flex: none; }
  .txt { color: var(--muted); font-size: var(--fs-sm); overflow-wrap: anywhere; min-width: 0; }
  .acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  @keyframes deal {
    from { transform: rotate(var(--tilt)) scaleX(0); opacity: 0; }
    to { transform: rotate(0) scaleX(1); opacity: 1; }
  }
  :global([data-motion='reduce']) li { animation: none; }
</style>
