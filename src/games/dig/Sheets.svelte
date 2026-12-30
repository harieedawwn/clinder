<script lang="ts">
  // The panels over the game: Xưởng, Sổ mỏ, question order, and the lab's bomb list.
  import type { BombId, Lv } from '../../core/dig/bombs'
  import type { Order } from '../../core/dig/learn'
  import type { Records } from '../../core/dig/records'
  import type { Ware } from '../../core/dig/shop'
  import type { RunState } from '../../core/dig/types'
  import { motionReduced } from '../../state/settings.svelte'
  import Segmented from '../../ui/Segmented.svelte'
  import Sheet from '../../ui/Sheet.svelte'
  import BombPicker from './BombPicker.svelte'
  import Book from './Book.svelte'
  import Workshop from './Workshop.svelte'

  let { ready, shop = $bindable(), book = $bindable(), prefs = $bindable(), picker = $bindable(), order = $bindable(), lab, run, version, upgradable, records, art, draw, onbuy, ongive }: {
    ready: boolean
    shop: boolean
    book: boolean
    prefs: boolean
    picker: boolean
    order: Order
    lab: boolean
    run: RunState
    version: number
    upgradable: BombId[]
    records: Records
    art: (id: BombId) => string
    draw: (id: BombId, lv: Lv, px: number, yaw: number) => ImageData
    onbuy: (what: Ware, type?: BombId) => void
    ongive: (id: BombId) => void
  } = $props()

  const ORDERS = [
    { id: 'smart', name: 'Thông minh', note: 'Câu hay sai quay lại sớm hơn, câu đã thuộc thưa dần.' },
    { id: 'seq', name: 'Theo thứ tự', note: 'Hỏi lần lượt theo thứ tự trong bộ.' },
    { id: 'random', name: 'Ngẫu nhiên', note: 'Trộn ngẫu nhiên, hỏi hết một vòng rồi trộn lại.' },
  ] as const
</script>

<Sheet bind:open={shop} title="Xưởng">
  {#if ready && shop}<Workshop {run} {version} bombs={upgradable} {art} {onbuy} />{/if}
</Sheet>
<Sheet bind:open={book} title="Sổ mỏ">
  {#if ready && book}<Book {records} {art} {draw} still={motionReduced()} />{/if}
</Sheet>
<Sheet bind:open={prefs} title="Thứ tự câu hỏi">
  <Segmented bind:value={order} label="Thứ tự câu hỏi" options={ORDERS} />
  <p class="hint">{ORDERS.find((o) => o.id === order)?.note}</p>
</Sheet>
{#if lab}
  <Sheet bind:open={picker} title="Thử mọi quả bom">
    {#if ready && picker}<BombPicker {art} onpick={ongive} />{/if}
  </Sheet>
{/if}

<style>
  .hint { margin-top: 10px; font-size: var(--fs-sm); color: var(--muted); }
</style>
