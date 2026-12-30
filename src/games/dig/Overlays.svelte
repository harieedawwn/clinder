<script lang="ts">
  // What covers the pit: a question, a bomb offer, the end of a run, or the "Bỏ lượt" confirmation.
  import type { BombId, Lv } from '../../core/dig/bombs'
  import { pickContract } from '../../core/dig/contracts'
  import { choose, reroll, skipOffer } from '../../core/dig/shop'
  import type { DigEvent, RunState } from '../../core/dig/types'
  import type { Item } from '../../core/types'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import QuestionCard, { type Revealed } from '../shared/QuestionCard.svelte'
  import ContractPick from './ContractPick.svelte'
  import EndPanel from './EndPanel.svelte'
  import OfferPick from './OfferPick.svelte'

  let { endBox = $bindable(), quit = $bindable(), ask, busy, won, snap, run, stats, level, art, lab, opened, onresolve, act, oncontract, onfresh, onstay, ontest }: {
    endBox?: HTMLDivElement
    quit: boolean
    ask: { item: Item; seed: number; left: number; rescue: boolean } | null
    busy: boolean
    won: boolean
    snap: { offer: RunState['offer']; over: boolean; inv: BombId[]; slots: number; rerolls: number; rescues: number; contracts: RunState['contracts'] }
    run: RunState
    stats: { label: string; value: number }[]
    level: (id: BombId) => Lv
    art: (id: BombId) => string
    lab: boolean
    opened: number
    oncontract: () => void
    onresolve: (r: Revealed) => void
    act: (events: DigEvent[] | null) => void
    onfresh: () => void
    onstay: () => void
    ontest: () => void
  } = $props()
</script>

{#if ask}
  <div class="veil">
    <div class="ask">
      <h2>{ask.rescue ? `Hết chỗ xếp. Trả lời đúng một câu để có bom${snap.rescues ? `, sau lần này còn ${snap.rescues} lượt cứu` : ', đây là lượt cứu cuối'}` : ask.left > 1 ? `Còn ${ask.left} câu` : 'Câu cuối'}</h2>
      {#key ask.seed}<QuestionCard item={ask.item} seed={ask.seed} {onresolve} />{/key}
    </div>
  </div>
{:else if snap.offer && !busy}
  <div class="veil">
    <OfferPick choices={snap.offer.choices} inv={snap.inv} slots={snap.slots} last={run.lastBomb} {level} {art} rerolls={snap.rerolls}
      onpick={(i, replace) => act(choose(run, i, replace))} onskip={() => act(skipOffer(run))} onreroll={() => act(reroll(run))} />
  </div>
{:else if snap.contracts.length && !busy && !won}
  <div class="veil"><ContractPick offers={snap.contracts} onpick={(i) => { pickContract(run, i); oncontract() }} /></div>
{:else if snap.over && !busy}
  <div class="veil"><EndPanel won={false} {lab} {stats} onagain={onfresh} onhome={() => go('/')} onstay={onfresh} {ontest} /></div>
{:else if won}
  <div class="crater" bind:this={endBox}>
    <EndPanel won {lab} {stats} {opened} {onstay} {ontest} onagain={onfresh} onhome={() => go('/')} />
  </div>
{:else if quit}
  <div class="veil">
    <div class="confirm">
      <h2>Bỏ lượt này?</h2>
      <p>Hố đang đào sẽ mất, bắt đầu lại từ đầu.</p>
      <Button variant="primary" onclick={() => { quit = false; onfresh() }}>Bỏ lượt</Button>
      <Button variant="quiet" onclick={() => (quit = false)}>Quay lại</Button><!-- slop-ok: game verb -->
    </div>
  </div>
{/if}

<style>
  .veil { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; overflow: auto; background: color-mix(in srgb, var(--bg) 95%, transparent); animation: show 180ms; overscroll-behavior: contain; }
  @keyframes show { from { opacity: 0; } }
  .ask, .confirm { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-content: start; width: min(100%, 620px); margin: 0 auto; padding: 12px; min-width: 0; }
  .ask { user-select: text; -webkit-user-select: text; }
  .confirm { max-width: 360px; padding-top: 25%; justify-items: center; text-align: center; }
  h2 { font-size: var(--fs-lg); font-weight: 600; line-height: 1.4; min-width: 0; overflow-wrap: anywhere; }
  .crater { position: absolute; left: 0; right: 0; bottom: 0; max-height: 62%; overflow: auto; background: var(--bg); border-radius: 22px 22px 0 0; animation: show 400ms; }
</style>
