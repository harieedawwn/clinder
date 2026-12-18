<script lang="ts">
  // Thử thách: picker (three index cards with records) → one game → result. docs/spec/games.md §2.
  import type { Component } from 'svelte'
  import { FULL_LADDER, FULL_STAGES, MIN_CARDS, MIN_LADDER, MIN_STAGES, missedIds, timedItems, wideItems, type DrawItem } from '../../core/challenge'
  import { parse } from '../../core/parse'
  import { saveBest } from '../../games/shared/record'
  import GameResult from '../../games/shared/GameResult.svelte'
  import { PLAYABLE } from '../../play/registry'
  import { play } from '../../lib/sound'
  import { hasMath, loadRender } from '../../render/rich.svelte'
  import { getSet } from '../../state/library.svelte'
  import { flush, loadProgress, progress, type Best } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import SaveBar from '../Shared/SaveBar.svelte'
  import type { Answered, GameProps } from './types'

  type Game = keyof Best

  const LOADERS: Record<Game, () => Promise<{ default: Component<GameProps> }>> = {
    ladder: () => import('./Ladder.svelte'),
    stages: () => import('./Stages.svelte'),
    cards: () => import('./Draw.svelte'),
  }
  const NAMES: Record<Game, string> = { ladder: 'Leo thang', stages: 'Ba chặng', cards: 'Rút thẻ' }
  const UNIT: Record<Game, string> = { ladder: 'điểm', stages: 'điểm', cards: 'điểm' }

  let { id }: { id: string } = $props()

  let title = $state('')
  let missing = $state(false)
  let wide = $state<DrawItem[]>([])
  let timed = $state<DrawItem[]>([])
  let known = new Set<string>()
  let game = $state<Game | null>(null)
  let Run = $state<Component<GameProps> | null>(null)
  let seed = $state(1)
  let out = $state<{ game: Game; value: number; record: boolean; missed: string[]; extra?: string } | null>(null)

  const best = $derived(progress.setId === id ? progress.data.best ?? {} : {})
  const counts = $derived({ ladder: wide.length >= MIN_LADDER, stages: timed.length >= MIN_STAGES, cards: wide.length >= MIN_CARDS })
  const fmt = (v: number | undefined) => (v === undefined ? 'Chưa có' : v.toLocaleString('vi-VN'))
  const pool = (g: Game) => (g === 'stages' ? timed : wide)

  $effect(() => {
    void (async () => {
      const rec = await getSet(id).catch(() => undefined)
      if (!rec) return void (missing = true)
      const set = parse(rec.source).set
      const render = loadRender(hasMath(rec.source))
      await loadProgress(id)
      await render
      title = set.title
      wide = wideItems(set)
      timed = timedItems(set)
      known = new Set(set.items.filter((it) => PLAYABLE.has(it.kind)).map((it) => it.id))
    })()
    return flush
  })

  async function start(g: Game) {
    seed = (Math.random() * 2 ** 32) >>> 0
    out = null
    Run = (await LOADERS[g]()).default
    game = g
  }

  function finish(g: Game, value: number, answers: Answered[], extra?: string) {
    const record = saveBest(g, value)
    flush()
    play(record ? 'achievement' : 'complete')
    game = null
    Run = null
    out = { game: g, value, record, missed: missedIds(answers), extra }
  }

  const ladderNote = $derived(wide.length >= FULL_LADDER ? '12 bậc' : '10 bậc')
  const stagesNote = $derived(timed.length >= FULL_STAGES ? '' : ' Làm nóng 30 giây.')
</script>

{#if missing}
  <section class="wrap"><p>Không tìm thấy bộ này.</p><Button icon="back" onclick={() => go('/')}>Thư viện</Button></section>
{:else if title}
  <section class="wrap">
    <SaveBar {id} />
    {#if !game}<h1>{title}</h1>{/if}

    {#if game && Run}
      <Run items={pool(game)} results={progress.data.results} {seed} {known} onend={(v, a, x) => finish(game!, v, a, x)} />
      <div class="stop"><Button variant="quiet" icon="close" onclick={() => { game = null; Run = null }}>Dừng</Button></div>
    {:else if out}
      <GameResult
        setId={id}
        name={NAMES[out.game]}
        value={out.value.toLocaleString('vi-VN')}
        unit={UNIT[out.game]}
        record={out.record}
        best={best[out.game] === undefined ? undefined : fmt(best[out.game])}
        missed={out.missed}
        extra={out.extra}
        onagain={() => start(out!.game)}
        onback={() => (out = null)}
      />
    {:else}
      <p class="lead">Chọn một trò chơi. Mỗi câu trả lời vẫn được tính vào lịch ôn.</p>
      {#if counts.ladder}
        <IndexCard tabs={[{ label: NAMES.ladder }]}>
          <div class="pick">
            <p>{ladderNote}, không tính giờ. Có bậc an toàn, hai lần trợ giúp: Bỏ hai và Đổi câu.</p>
            <p class="rec num">Kỷ lục: {fmt(best.ladder)}</p>
            <Button variant="primary" icon="next" onclick={() => start('ladder')}>Chơi</Button>
          </div>
        </IndexCard>
      {/if}
      {#if counts.stages}
        <IndexCard tabs={[{ label: NAMES.stages }]}>
          <div class="pick">
            <p>Làm nóng, tăng tốc, về đích với mức cược.{stagesNote}</p>
            <p class="rec num">Kỷ lục: {fmt(best.stages)}</p>
            <Button variant="primary" icon="clock" onclick={() => start('stages')}>Chơi</Button>
          </div>
        </IndexCard>
      {/if}
      {#if counts.cards}
        <IndexCard tabs={[{ label: NAMES.cards }]}>
          <div class="pick">
            <p>Mười lượt. Đúng thì rút một thẻ úp: điểm, nhân điểm, Khiên, Nhân đôi hoặc Thẻ xui.</p>
            <p class="rec num">Kỷ lục: {fmt(best.cards)}</p>
            <Button variant="primary" icon="copy" onclick={() => start('cards')}>Chơi</Button>
          </div>
        </IndexCard>
      {/if}
      <div class="home"><Button variant="quiet" icon="back" onclick={() => go('/')}>Thư viện</Button></div>
    {/if}
  </section>
{/if}

<style>
  .wrap {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; max-width: 640px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(32px + var(--safe-b)) max(16px, var(--safe-l));
  }
  .wrap > :global(*) { min-width: 0; }
  h1 { font-size: var(--fs-md); color: var(--muted); overflow-wrap: anywhere; }
  .lead { color: var(--muted); font-size: var(--fs-sm); }
  .pick { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; justify-items: start; }
  .pick p { overflow-wrap: anywhere; }
  .rec { font-size: var(--fs-sm); color: var(--muted); }
  .home, .stop { margin-left: -12px; }
</style>
