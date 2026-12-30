<script lang="ts">
  // "Hiện FPS" and "Đo máy": the game's real numbers on this device.
  import { copyText } from '../../lib/clipboard'
  import Button from '../../ui/Button.svelte'
  import { toast } from '../../ui/toast.svelte'
  import type { Game } from './game'
  import { gpuName, Meter, summary, type Reading } from './perf'

  let { game, ids, fps, measuring = $bindable(false) }: { game: () => Game | null; ids: () => string[]; fps: boolean; measuring?: boolean } = $props()

  let now = $state.raw<Reading | null>(null)
  let gpu = $state('')
  let line = $state('')

  $effect(() => {
    const stage = game()?.stage
    if (!fps || !stage || measuring) return
    gpu = gpuName(stage)
    const meter = new Meter(stage, 90, (r) => (now = r))
    now = meter.read()
    stage.onframe = meter.frame
    stage.wake()
    return () => { if (stage.onframe === meter.frame) stage.onframe = null }
  })

  export async function measure() {
    const g = game()
    if (!g || g.busy || measuring) return
    measuring = true
    line = ''
    const from = g.stage.governor.level
    const meter = new Meter(g.stage, 2000)
    g.stage.onframe = meter.frame
    await g.trial(ids())
    g.stage.onframe = null
    line = summary(g.stage, meter.read(), from)
  }

  async function copy() {
    toast((await copyText(line)) ? 'Đã sao chép' : 'Không sao chép được. Hãy nhấn giữ dòng chữ rồi chọn Sao chép.')
  }
</script>

{#if fps && now && !measuring}
  <p class="fps" aria-hidden="true">
    <b>{now.fps.toFixed(0)} fps</b> · p95 {now.p95.toFixed(1)} ms<br />
    {now.calls} lệnh vẽ · {(now.triangles / 1000).toFixed(0)}k tam giác<br />
    DPR {now.ratio.toFixed(2)} · mức {now.level}<br />
    {gpu}
  </p>
{/if}

{#if measuring}
  <div class="panel" role="status">
    {#if line}
      <p class="line">{line}</p>
      <div class="go">
        <Button variant="primary" onclick={copy}>Sao chép</Button>
        <Button onclick={() => (measuring = false)}>Đóng</Button>
      </div>
    {:else}
      <p>Đang đo máy, khoảng 10 giây</p>
    {/if}
  </div>
{/if}

<style>
  .fps { position: absolute; left: 10px; top: 150px; max-width: calc(100% - 20px); padding: 6px 10px; border-radius: 10px; background: #161024e0; color: #f4ecff; font-size: 0.75rem; line-height: 1.45; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; pointer-events: none; }
  .fps b { font-weight: 600; }
  .panel {
    position: absolute; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; gap: 12px; min-height: max(clamp(92px, 16%, 124px), 170px);
    padding: 16px 16px calc(16px + var(--safe-b)); background: var(--bg); border-radius: 22px 22px 0 0; text-align: center;
  }
  .line { min-width: 0; overflow-wrap: anywhere; text-align: left; font-size: var(--fs-sm); line-height: 1.5; user-select: text; -webkit-user-select: text; }
  .go { display: flex; justify-content: center; gap: 8px; }
</style>
