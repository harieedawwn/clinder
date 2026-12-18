<script lang="ts">
  // Shared result card: score, record, "Làm lại câu sai" for exactly the missed items.
  import { startOptions } from '../../state/session.svelte'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import Mark from '../../ui/Mark.svelte'

  let { setId, name, value, unit, record, best, missed, extra, onagain, onback }: {
    setId: string
    name: string
    value: string
    unit: string
    record: boolean
    best?: string
    missed: string[]
    extra?: string
    onagain: () => void
    onback: () => void
  } = $props()

  function retryMissed() {
    startOptions.fresh = true
    startOptions.mode = 'practice'
    startOptions.only = missed
    go(`/play/${setId}`)
  }
</script>

<IndexCard>
  <div class="out">
    <p class="name">{name}</p>
    <p class="big num"><Mark strong on={record} delay={200}>{value}</Mark></p>
    <p class="unit">{unit}{record ? ' · kỷ lục mới' : ''}</p>
    {#if extra}<p class="unit">{extra}</p>{/if}
    {#if !record && best}<p class="rec num">Kỷ lục: {best}</p>{/if}
    <div class="acts">
      <Button variant="primary" icon="retry" onclick={onagain}>Chơi lại</Button>
      {#if missed.length}<Button icon="retry" onclick={retryMissed}>Làm lại câu sai ({missed.length})</Button>{/if}
      <Button icon="back" onclick={onback}>Chọn trò khác</Button>
    </div>
  </div>
</IndexCard>

<style>
  .out { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; justify-items: start; }
  .name { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); }
  .big { font-size: 3.5rem; font-weight: 600; line-height: 1; letter-spacing: -0.02em; overflow-wrap: anywhere; }
  .unit { color: var(--muted); }
  .rec { font-size: var(--fs-sm); color: var(--muted); }
  .acts { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
</style>
