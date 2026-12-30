<script lang="ts">
  // The plain-HTML controls around the pit: coins, menu and energy on top, the hand and Kích nổ above the tray.
  // On a wide screen the same two blocks dock into a rail on the right.
  import type { BombId } from '../../core/dig/bombs'
  import type { Snippet } from 'svelte'
  import { cue } from '../../lib/sfx/dig'
  import Button from '../../ui/Button.svelte'
  import Menu, { type MenuItem } from '../../ui/Menu.svelte'
  import BombSlots from './BombSlots.svelte'
  import EnergyBar from './EnergyBar.svelte'

  let {
    head = $bindable(), foot = $bindable(), purse = $bindable(), gone, ready, busy, coins, bump, charges, part, canAsk, inv, slots, carrying, armed, menu, chips, art, level, onask, ondrag, onboom, onshop, onbook,
  }: {
    head?: HTMLDivElement
    foot?: HTMLDivElement
    purse?: HTMLSpanElement
    gone: boolean
    ready: boolean
    busy: boolean
    coins: number
    bump: number
    charges: number
    part: number
    canAsk: boolean
    inv: BombId[]
    slots: number
    carrying: number
    armed: number
    menu: MenuItem[]
    /** Under the energy bar: what this run carries. */
    chips?: Snippet
    art: (id: BombId) => string
    level: (id: BombId) => number
    onask: () => void
    ondrag: (index: number, e: PointerEvent) => void
    onboom: () => void
    onshop: () => void
    onbook: () => void
  } = $props()
</script>

<div class="rail" class:gone aria-hidden="true"></div>

<div class="head" bind:this={head} class:gone>
  <div class="row">
    <span class="coins" bind:this={purse}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f6c044" stroke="#8a5a1c" stroke-width="1.75" /><path d="M12 7.5v9" stroke="#8a5a1c" stroke-width="2.5" stroke-linecap="round" /></svg>
      {#key bump}<b class:hop={bump > 0}>{coins}</b>{/key}
      <span class="sr">xu</span>
    </span>
    <span class="tools">
      <Button variant="quiet" onclick={onshop}>Xưởng</Button><!-- slop-ok: button variant -->
      <Button variant="quiet" onclick={onbook}>Sổ mỏ</Button><!-- slop-ok: button variant -->
      <Menu items={menu} label="Tùy chọn ván" />
    </span>
  </div>
  <EnergyBar {charges} {part} disabled={!canAsk || busy} onopen={onask} />
  {@render chips?.()}
</div>

<div class="foot" bind:this={foot} class:gone>
  {#if ready}
    <BombSlots {inv} {slots} {carrying} disabled={busy} {art} {level} {ondrag} />
    {#if armed && !busy}
      <button class="boom" onclick={onboom} onpointerdown={() => cue('pick')}>Kích nổ</button>
    {/if}
  {/if}
</div>

<style>
  .head, .foot { position: absolute; left: 50%; translate: -50% 0; width: 100%; padding: 0 14px; min-width: 0; pointer-events: none; transition: opacity 200ms; }
  .head > :global(*), .row > :global(*), .foot > :global(*) { pointer-events: auto; }
  /* the controls belong to the game's night, whatever the app theme; questions keep the reader's theme */
  .head, .foot {
    --ink: #f4ecff; --muted: #b9add4; --raised: #342a52; --line: #4b3f70; --accent: #ffc247; --on-accent: #2c1a06; --mark-strong: #ffc247;
    color: var(--ink);
  }
  .head { top: 0; padding-bottom: 10px; padding-top: 4px; background: var(--night); display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; pointer-events: none; }
  .tools { display: flex; align-items: center; min-width: 0; }
  .foot { bottom: calc(clamp(92px, 16%, 124px) + 4px); display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 62px; }
  .rail { display: none; }
  .gone { opacity: 0; visibility: hidden; }
  .coins { display: inline-flex; align-items: center; gap: 8px; font-size: var(--fs-lg); font-variant-numeric: tabular-nums; }
  .coins b { font-weight: 600; }
  .hop { display: inline-block; animation: hop 160ms var(--ease-out); }
  @keyframes hop { 40% { transform: scale(1.22); } }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .boom {
    min-height: 50px; padding: 0 14px; border-radius: var(--r-ctl); background: #e8503f; color: #fff; font-size: var(--fs-md); font-weight: 600; line-height: 1.4; white-space: nowrap;
    animation: hop 200ms var(--ease-out); transition: transform 120ms var(--ease-out);
  }
  .boom:active { transform: scale(0.96); }
  /* desktop: a docked rail on the right (DigRun leaves the same width out of the camera's frame) */
  @media (min-width: 900px) {
    .rail { display: block; position: absolute; top: 0; bottom: 0; right: 0; width: var(--dock); border-left: 1px solid #4b3f70; pointer-events: none; }
    .rail.gone { display: none; }
    .head, .foot { left: auto; right: 0; translate: none; width: var(--dock); padding: 0 18px; }
    .head { padding-top: 14px; background: transparent; gap: 14px; }
    .foot { top: 250px; bottom: auto; flex-direction: column; align-items: stretch; gap: 14px; }
    .foot :global(.slots) { justify-content: flex-start; }
    .foot :global(.slot) { width: 62px; height: 62px; }
  }
  :global([data-motion='reduce']) .hop, :global([data-motion='reduce']) .boom { animation: none; }
  @media (prefers-reduced-motion: reduce) { .hop, .boom { animation: none; } }
</style>
