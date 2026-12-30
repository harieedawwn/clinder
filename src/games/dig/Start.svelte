<script lang="ts">
  // Before a run: one of three mines, then one of three lối chơi. "Mỏ hôm nay" starts with one tap.
  import { BIOMES, type BiomeId } from '../../core/dig/biomes'
  import { DEPTH } from '../../core/dig/depth'
  import type { Records } from '../../core/dig/records'
  import type { Setup } from '../../core/dig/run'
  import type { Choices, Daily } from '../../core/dig/setup'
  import { STYLES } from '../../core/dig/styles'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'
  import type { Pictures } from './pictures'

  let { choices, today, records, art, onstart }: {
    choices: Choices
    today: Daily
    records: Records
    art: Pictures
    onstart: (setup: Setup, seed?: number) => void
  } = $props()

  let biome = $state<BiomeId | null>(null)
  let depth = $state(0)
  const daily = $derived(records.daily?.day === today.day ? records.daily : null)
  const best = $derived(records.depths[depth]?.score ?? 0)

  function step(d: number) {
    depth = Math.max(0, Math.min(records.unlocked, depth + d))
    play('select')
  }
</script>

<div class="start" role="dialog" aria-label="Ván mới">
  <div class="col">
    {#if !biome}
      <h2>Chọn mỏ</h2>
      {#if records.unlocked > 0}
        <div class="depth">
          <span>Độ sâu</span>
          <button onclick={() => step(-1)} disabled={depth === 0} aria-label="Nông hơn">−</button>
          <b>{depth}</b>
          <button onclick={() => step(1)} disabled={depth === records.unlocked} aria-label="Sâu hơn">+</button>
          <p>{depth ? DEPTH[depth - 1].about : 'Mỏ như thường.'}{#if best}<span>Kỷ lục {best} điểm</span>{/if}</p>
        </div>
      {/if}
      <ul>
        {#each choices.biomes as id (id)}
          <li>
            <button class="card" onclick={() => { play('select'); biome = id }}>
              <img src={art.mine(id)} alt="" width="96" height="96" draggable="false" />
              <span class="text"><strong>{BIOMES[id].name}</strong><span>{BIOMES[id].twist}</span></span>
            </button>
          </li>
        {/each}
        <li>
          <button class="card today" onclick={() => { play('select'); onstart({ biome: today.biome, style: today.style, daily: today.day, contract: true }, today.seed) }}>
            <img src={art.mine(today.biome)} alt="" width="96" height="96" draggable="false" />
            <span class="text">
              <strong>Mỏ hôm nay</strong>
              <span>{BIOMES[today.biome].name}, lối chơi {STYLES[today.style].name}</span>
              <span class="score">{daily ? `${daily.won ? 'Đã phá đảo, ' : ''}cao nhất ${daily.score} điểm` : 'Chưa đào hôm nay'}</span>
            </span>
          </button>
        </li>
      </ul>
    {:else}
      <h2>Chọn lối chơi</h2>
      <ul>
        {#each choices.styles as id (id)}
          <li>
            <button class="card style" onclick={() => { play('select'); onstart({ biome: biome!, style: id, depth, contract: true }) }}>
              <span class="text"><strong>{STYLES[id].name}</strong><span>{STYLES[id].about}</span></span>
            </button>
          </li>
        {/each}
      </ul>
      <div class="back"><Button variant="quiet" onclick={() => (biome = null)}>Đổi mỏ</Button></div><!-- slop-ok: game verb -->
    {/if}
  </div>
</div>

<style>
  .start {
    --ink: #f4ecff; --muted: #b9add4; --raised: #2f254c; --line: #4b3f70;
    position: absolute; inset: 0; z-index: 2; overflow: auto; overscroll-behavior: contain; background: var(--night); color: var(--ink); display: grid; grid-template-columns: minmax(0, 1fr); align-content: safe center;
  }
  .col { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: min(100%, 480px); margin: 0 auto; padding: 16px 14px calc(16px + var(--safe-b)); min-width: 0; }
  h2 { font-size: var(--fs-xl); font-weight: 600; line-height: 1.3; }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .card {
    display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 76px; padding: 10px 14px 10px 8px; text-align: left; border-radius: var(--r-card); background: var(--raised); border: 1px solid var(--line); color: var(--ink);
    transition: transform 160ms var(--ease-out); animation: rise 260ms var(--ease-out) backwards;
  }
  li:nth-child(2) .card { animation-delay: 50ms; }
  li:nth-child(3) .card { animation-delay: 100ms; }
  li:nth-child(4) .card { animation-delay: 150ms; }
  .card:active { transform: scale(0.98); }
  @media (hover: hover) { .card:hover { border-color: #ffc247; } }
  img { flex: none; width: 96px; height: 96px; }
  .style { padding: 14px; }
  .today { border-color: #ffc247; margin-top: 6px; }
  .text { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; min-width: 0; }
  .text strong { font-size: var(--fs-lg); font-weight: 600; line-height: 1.4; }
  .text span { font-size: var(--fs-sm); color: var(--muted); line-height: 1.5; overflow-wrap: anywhere; }
  .text .score { color: #ffc247; font-variant-numeric: tabular-nums; }
  .depth { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
  .depth button { width: 44px; height: 44px; border-radius: var(--r-ctl); background: var(--raised); border: 1px solid var(--line); color: var(--ink); font-size: var(--fs-lg); }
  .depth button:disabled { opacity: 0.4; }
  .depth b { min-width: 2ch; text-align: center; font-size: var(--fs-xl); font-variant-numeric: tabular-nums; }
  .depth p { flex: 1 1 100%; min-width: 0; font-size: var(--fs-sm); color: var(--muted); }
  .depth p span { display: block; font-variant-numeric: tabular-nums; }
  .back { display: flex; justify-content: center; }
  @keyframes rise { from { opacity: 0; transform: translateY(12px); } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
  :global([data-motion='reduce']) .card { animation: none; }
</style>
