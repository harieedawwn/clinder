<script lang="ts">
  // Tiny pictures of what each mode looks like; the picked one plays its move once.
  import type { ModeId } from './modes'
  let { id, on = false }: { id: ModeId; on?: boolean } = $props()
</script>

<svg viewBox="0 0 96 64" class:on aria-hidden="true">
  {#if id === 'practice'}
    <rect class="sheet" x="8" y="4" width="80" height="16" rx="6" /><rect class="pick" x="8" y="24" width="80" height="16" rx="6" /><rect class="sheet" x="8" y="44" width="80" height="16" rx="6" />
    <circle class="dim" cx="18" cy="12" r="4.5" /><circle class="strong" cx="18" cy="32" r="4.5" /><circle class="dim" cx="18" cy="52" r="4.5" />
    <path class="line" d="M30 12H70M30 52H62" /><path class="line in" d="M30 32H66" /><path class="tick" d="m74 32 3 3 6-6" pathLength="1" />
  {:else if id === 'test'}
    {#each [0, 1, 2, 3] as r (r)}
      {#each [0, 1, 2, 3] as c (c)}<circle class={[1, 3, 0, 2][r] === c ? 'strong fill' : 'dim'} style:--d="{r * 70}ms" cx={14 + c * 13} cy={11 + r * 14} r="4.8" />{/each}
    {/each}
    <circle class="sheet" cx="76" cy="32" r="13" /><path class="hand" d="M76 32V23.5" /><path class="hand" d="M76 32h6" />
  {:else if id === 'cards'}
    <rect class="back" x="30" y="6" width="44" height="50" rx="8" transform="rotate(9 52 31)" />
    <g class="front"><rect class="sheet solid" x="22" y="8" width="44" height="50" rx="8" /><path class="line" d="M32 26H56M32 35H50" /></g>
  {:else if id === 'skim'}
    <path class="line" d="M10 9H86M10 19H64" /><rect class="cover" x="8" y="27" width="68" height="14" rx="6" /><path class="line" d="M10 51H78M10 60H54" />
  {:else if id === 'dig'}
    {#each [[0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [0, 2], [1, 2], [4, 2], [5, 2], [0, 1], [5, 1]] as [c, r], i (i)}<rect class={i % 4 === 1 ? 'mid' : 'dimfill'} x={9 + c * 13} y={6 + r * 13} width="12" height="12" rx="3" />{/each}
    <g class="land"><rect class="gold" x="35" y="32" width="12" height="12" rx="3" /><rect class="gold" x="48" y="32" width="12" height="12" rx="3" /><rect class="gold" x="48" y="45" width="12" height="12" rx="3" /></g>
  {:else}
    <rect class="sheet solid" x="26" y="4" width="44" height="56" rx="5" /><path class="line" d="M34 15H62M34 24H54M34 33H60M34 42H50" /><rect class="gold slide" x="34" y="48" width="20" height="5" rx="2.5" />
  {/if}
</svg>

<style>
  svg { width: 100%; height: 100%; }
  .sheet { fill: var(--raised); stroke: var(--hair); }
  .dim { fill: none; stroke: var(--muted); stroke-width: 1.4; opacity: 0.6; }
  .dimfill { fill: color-mix(in srgb, var(--ink) 20%, transparent); }
  .mid { fill: var(--teal); }
  .strong { fill: var(--accent); }
  .pick { fill: var(--good-soft); stroke: var(--good); }
  .line { fill: none; stroke: color-mix(in srgb, var(--ink) 30%, transparent); stroke-width: 4; stroke-linecap: round; }
  .line.in { stroke: var(--good); }
  .tick { fill: none; stroke: var(--good); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; }
  .hand { stroke: var(--accent); stroke-width: 2.6; stroke-linecap: round; transform-origin: 76px 32px; }
  .back { fill: var(--accent); }
  .cover, .gold { fill: var(--mark-strong); }
  .on .tick { animation: draw 380ms var(--ease-out) both; }
  .on .fill { animation: pop 320ms var(--d) var(--spring) backwards; transform-box: fill-box; transform-origin: center; }
  .on .hand:last-child { animation: turn 600ms var(--ease-out); }
  .on .front { animation: lift 460ms var(--ease-out); transform-origin: 22px 58px; }
  .on .cover { animation: peel 420ms var(--ease-out); transform-origin: 8px 0; }
  .on .land { animation: fall 420ms var(--ease-out); }
  .on .slide { animation: peel 360ms var(--ease-out); transform-origin: 34px 0; }
  @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @keyframes pop { from { transform: scale(0.4); opacity: 0; } }
  @keyframes turn { from { transform: rotate(-270deg); } }
  @keyframes lift { from { transform: rotate(-14deg) translateX(-8px); } }
  @keyframes peel { from { transform: scaleX(0); } }
  @keyframes fall { from { transform: translateY(-36px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .on * { animation: none !important; } }
</style>
