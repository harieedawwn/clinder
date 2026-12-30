<script lang="ts">
  // Replays the six signature transitions on the real components.
  import { tick } from 'svelte'
  import type { DemoSet } from './demo'
  import { SETS } from './demo'
  import Ic from './Ic.svelte'
  import type { LookIcon } from './icons'
  import ModeTile from './ModeTile.svelte'
  import Quiz from './Quiz.svelte'
  import Score from './Score.svelte'
  import SetCard from './SetCard.svelte'

  let { onopen, onsession, ontheme }: { onopen: (s: DemoSet, el: HTMLElement) => void; onsession: (el: HTMLElement) => void; ontheme: (e: MouseEvent) => void } = $props()

  const MOVES: { id: string; name: string; icon: LookIcon }[] = [
    { id: 'open', name: 'Mở bộ', icon: 'cards' },
    { id: 'enter', name: 'Vào bài', icon: 'play' },
    { id: 'pick', name: 'Chọn đáp án', icon: 'target' },
    { id: 'next', name: 'Câu tiếp', icon: 'arrow-right' },
    { id: 'theme', name: 'Sáng tối', icon: 'moon' },
    { id: 'score', name: 'Kết quả', icon: 'exam' },
  ]
  let on = $state('pick')
  let round = $state(0)
  let stage: HTMLElement
  let quiz = $state<Quiz>()

  async function replay(id: string, e: MouseEvent) {
    if (id === 'theme') return ontheme(e)
    const fresh = on !== id
    on = id
    if (id === 'pick' || id === 'score') round++
    await tick()
    if (id === 'open' || id === 'enter') {
      if (fresh) stage.scrollIntoView({ block: 'nearest' })
      const el = stage.querySelector('button')
      if (el) id === 'open' ? onopen(SETS[0], el) : onsession(el)
    } else if (id === 'pick') {
      const row = stage.querySelectorAll<HTMLElement>('[role=radio]')[1]
      const r = row.getBoundingClientRect()
      setTimeout(() => row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: r.left + r.width * 0.7, clientY: r.top + r.height / 2 })), 200)
    } else if (id === 'next') quiz?.next()
  }
</script>

<div class="moves">
  {#each MOVES as m (m.id)}<button class="move tap" class:on={on === m.id} onclick={(e) => replay(m.id, e)}><Ic name={m.icon} />{m.name}</button>{/each}
</div>
<div class="stage" bind:this={stage}>
  {#if on === 'open'}<div class="one"><SetCard set={SETS[0]} onopen={(el) => onopen(SETS[0], el)} /></div>
  {:else if on === 'enter'}<div class="one tile"><ModeTile id="practice" name="Luyện tập" on role={undefined} onclick={onsession} /></div>
  {:else if on === 'score'}{#key round}<Score score={8.5} right={17} total={20} wrong={[0, 1, 2]} onagain={() => round++} />{/key}
  {:else}{#key round}<Quiz bind:this={quiz} />{/key}{/if}
</div>

<style>
  .moves { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .move {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 76px; min-width: 0; padding: 8px 4px;
    border-radius: 18px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair); font-size: var(--fs-sm); font-weight: 600; line-height: 1.4;
  }
  .move.on { background: var(--accent-soft); color: var(--accent); box-shadow: 0 0 0 2.5px var(--accent); }
  .stage { margin-top: 20px; min-width: 0; overflow-x: clip; overflow-clip-margin: 24px; }
  .one { max-width: 380px; }
  .one.tile { max-width: 168px; }
  @media (min-width: 900px) { .moves { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
</style>
