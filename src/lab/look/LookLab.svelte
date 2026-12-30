<script lang="ts">
  // #/lab/look: the v3 taste gate. One page, a switcher per choice, everything drawn with the real pieces.
  import './look.css'
  import { startPwa } from '../../lib/pwa'
  import { themeReveal } from '../../lib/vt'
  import { toast } from '../../ui/toast.svelte'
  import Toast from '../../ui/Toast.svelte'
  import { SETS, type DemoSet } from './demo'
  import { glass, lens, startGlass } from './glass.svelte'
  import Ic from './Ic.svelte'
  import IconSheet from './IconSheet.svelte'
  import KeyDemo from './KeyDemo.svelte'
  import KeyRow from './KeyRow.svelte'
  import ModeArt from './ModeArt.svelte'
  import ModePicker from './ModePicker.svelte'
  import { MODES } from './modes'
  import MotionLab from './MotionLab.svelte'
  import PalettePick from './PalettePick.svelte'
  import { CHOICES, picks, savePicks, setTheme, summary, theme } from './picks.svelte'
  import PickTile from './PickTile.svelte'
  import Session from './Session.svelte'
  import SetCard from './SetCard.svelte'

  const url = (bg: string, dark: boolean) => `url(${import.meta.env.BASE_URL}look/${bg}-${dark ? 'dark' : 'light'}.webp)`
  const now = $derived(theme())
  const dark = $derived(now === 'dem')
  let picker: ModePicker
  let session: Session
  let from: HTMLElement | null = null

  if (import.meta.env.PROD) startPwa()
  $effect(startGlass)
  $effect(() => {
    const root = document.documentElement
    root.dataset.look = picks.palette
    root.dataset.theme = now
    root.dataset.glass = glass.tier
    root.dataset.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'full'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim())
    savePicks()
  })

  function openSet(s: DemoSet, el: HTMLElement) {
    from = el
    picker.open(s, el)
  }
  function flip(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const id = dark ? picks.day : 'dem'
    void themeReveal(r.left + r.width / 2, r.top + r.height / 2, () => setTheme(id))
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(summary())
      toast('Đã sao chép')
    } catch {
      toast('Không sao chép được, cậu chụp màn hình giúp nhé')
    }
  }
</script>

<div class="look-bg" style:background-image={url(picks.bg, dark)}></div>

<header class="top">
  <img src="{import.meta.env.BASE_URL}look/icon.svg" alt="" width="40" height="40" /><span class="app">clinder</span>
  <button class="look-btn round tap" aria-label={dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'} onclick={flip}><Ic name={dark ? 'sun' : 'moon'} size={22} /></button>
</header>

<main class="page">
  <h1>Chọn giao diện mới</h1>

  <section>
    <h2>Nền</h2>
    <div class="picks two" role="radiogroup" aria-label="Nền">
      {#each Object.entries(CHOICES.bg.of) as [id, name] (id)}
        <PickTile {name} on={picks.bg === id} onclick={() => (picks.bg = id)}><span class="bg" class:dark style:background-image={url(id, dark)}></span></PickTile>
      {/each}
    </div>
  </section>

  <section>
    <h2>Màu</h2>
    <PalettePick />
  </section>

  <section>
    <h2>Biểu tượng</h2>
    <IconSheet />
  </section>

  <section>
    <h2>Chọn cách học</h2>
    <div class="picks two" role="radiogroup" aria-label="Chọn cách học">
      {#each Object.entries(CHOICES.grid.of) as [id, name] (id)}
        <PickTile {name} on={picks.grid === id} onclick={() => (picks.grid = id)}>
          <span class="mini" class:three={id === 'three'}>{#each MODES as m (m.id)}<span><ModeArt id={m.id} /></span>{/each}</span>
        </PickTile>
      {/each}
    </div>
    <div class="sets">{#each SETS as s (s.id)}<SetCard set={s} onopen={(el) => openSet(s, el)} />{/each}</div>
  </section>

  <section>
    <h2>Đáp án</h2>
    <div class="picks three" role="radiogroup" aria-label="Đáp án">
      {#each Object.entries(CHOICES.key.of) as [id, name] (id)}
        <PickTile {name} on={picks.key === id} onclick={() => (picks.key = id)}><span class="keymini"><KeyRow look={id} letter="B" correct>10 cm</KeyRow></span></PickTile>
      {/each}
    </div>
    <KeyDemo look={picks.key} />
  </section>

  <section>
    <h2>Chuyển động</h2>
    <MotionLab onopen={openSet} onsession={(el) => void session.open(el, null)} ontheme={flip} />
  </section>
</main>

<div class="bar glass" use:lens={26}>
  <span class="now">{CHOICES.bg.of[picks.bg as 'silk']}, {CHOICES.palette.of[picks.palette as 'v3']}, {CHOICES.grid.of[picks.grid as 'two']}, {CHOICES.key.of[picks.key as 'sheet']}</span>
  <button class="look-btn main tap" onclick={copy}><Ic name="copy" size={20} />Sao chép</button>
</div>

<ModePicker bind:this={picker} columns={picks.grid as 'two'} onstart={(tile, _, after) => void session.open(tile, from, after)} />
<Session bind:this={session} />
<Toast />

<style>
  .top { display: flex; align-items: center; gap: 12px; max-width: 1240px; margin: 0 auto; padding: calc(12px + var(--safe-t)) 16px 8px; }
  .app { flex: 1; font-size: var(--fs-lg); font-weight: 600; }
  .page { max-width: 1240px; margin: 0 auto; padding: 24px 16px calc(128px + var(--safe-b)); }
  h1 { max-width: 12ch; font-size: clamp(2rem, 1.4rem + 2.6vw, 3.25rem); line-height: 1.18; letter-spacing: -0.02em; text-wrap: balance; }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; margin-top: 56px; }
  h2 { font-size: var(--fs-xl); }
  .picks { display: grid; gap: 12px; }
  .two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .picks.three { grid-template-columns: minmax(0, 1fr); }
  .bg { display: block; aspect-ratio: 4 / 3; background: var(--bg) right top / 130% auto no-repeat; background-blend-mode: multiply; }
  .bg.dark { background-blend-mode: screen; }
  .mini { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; align-content: center; width: min(100%, 200px); height: 100%; margin: 0 auto; padding: 10px; }
  .mini.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mini > span { aspect-ratio: 1; padding: 12%; border-radius: 9px; background: var(--well); }
  .sets { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .keymini { display: block; padding: 6px; }
  .bar {
    position: fixed; z-index: 5; left: 50%; bottom: calc(12px + var(--safe-b)); display: flex; align-items: center; gap: 12px;
    width: min(640px, calc(100% - 24px)); padding: 8px 8px 8px 20px; border-radius: 26px; transform: translateX(-50%);
  }
  .bar.glass { position: fixed; }
  .now { flex: 1; min-width: 0; font-size: var(--fs-xs); font-weight: 500; line-height: 1.45; }
  .bar .look-btn { border-radius: 18px; }
  @media (min-width: 700px) { .picks.three, .sets { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1000px) {
    .top, .page { padding-inline: 40px; }
    section { grid-template-columns: 200px minmax(0, 1fr); column-gap: 40px; margin-top: 88px; }
    section > :global(*) { grid-column: 2; }
    h2 { grid-column: 1; grid-row: 1 / span 4; position: sticky; top: 32px; align-self: start; }
    .picks.two { max-width: 640px; }
  }
</style>
