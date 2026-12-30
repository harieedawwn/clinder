<script lang="ts">
  // Việc phụ: one goal for the run, paid with a cổ vật. Skipping is fine.
  import { CONTRACTS, type ContractId } from '../../core/dig/contracts'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'

  let { offers, onpick }: { offers: readonly ContractId[]; onpick: (i: number | null) => void } = $props()
</script>

<div class="pick" role="dialog" aria-label="Chọn việc phụ">
  <h2>Chọn việc phụ</h2>
  <p>Làm xong được một cổ vật.</p>
  <ul>
    {#each offers as id, i (id)}
      <li><button onclick={() => { play('select'); onpick(i) }}>{CONTRACTS[id].name}</button></li>
    {/each}
  </ul>
  <Button variant="quiet" onclick={() => onpick(null)}>Bỏ qua</Button><!-- slop-ok: game verb -->
</div>

<style>
  .pick { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 12px; width: min(100%, 420px); margin: auto; padding: 20% 14px 16px; text-align: center; min-width: 0; }
  h2 { font-size: var(--fs-xl); font-weight: 600; }
  p { color: var(--muted); font-size: var(--fs-sm); }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; width: 100%; list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  button:not(:global(.btn)) { min-width: 0; min-height: 52px; padding: 10px 14px; border-radius: var(--r-ctl); background: var(--raised); border: 1px solid var(--line); color: var(--ink); font-size: var(--fs-md); line-height: 1.4; overflow-wrap: anywhere; }
  button:not(:global(.btn)):active { transform: scale(0.98); }
</style>
