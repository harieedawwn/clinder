<script lang="ts">
  // Answer row: ink spreads from the tap point and fills the whole row (v3-look §2.3); the verdict spreads from the same point.
  import Rich from '../../render/Rich.svelte'
  import Ic from './Ic.svelte'
  let { letter, text, picked, verdict, locked, onpick }: {
    letter: string; text: string; picked: boolean; verdict: 'good' | 'bad' | null; locked: boolean; onpick: () => void
  } = $props()

  let at = $state('50% 50%')
  function pick(e: MouseEvent) {
    if (locked) return
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    // Keyboard clicks report 0,0: start from the letter instead.
    at = e.detail === 0 ? '30px 50%' : `${e.clientX - r.left}px ${e.clientY - r.top}px`
    onpick()
  }
</script>

<button class="opt {verdict ?? ''}" class:picked style:--at={at} role="radio" aria-checked={picked} aria-disabled={locked} onclick={pick}>
  <span class="wet" aria-hidden="true"></span><span class="soak" aria-hidden="true"></span><span class="stain" aria-hidden="true"></span>
  <span class="bubble">{letter}</span>
  <span class="text"><Rich inline src={text} /></span>
  <span class="icon">{#if verdict}<Ic name={verdict === 'good' ? 'check-circle' : 'x-circle'} />{/if}</span>
</button>

<style>
  .opt {
    position: relative; isolation: isolate; overflow: hidden; display: grid; grid-template-columns: 32px minmax(0, 1fr) 24px; align-items: center; gap: 12px;
    width: 100%; min-height: 56px; padding: 10px 14px 10px 12px; border-radius: 16px; background: var(--well); text-align: left;
  }
  .opt[aria-disabled='true'] { cursor: default; }
  .wet, .soak, .stain { position: absolute; inset: 0; z-index: -1; clip-path: circle(0 at var(--at)); transition: clip-path 240ms var(--ease-out); }
  .wet { background: color-mix(in srgb, var(--accent) 34%, transparent); opacity: 0; }
  .soak { background: var(--accent-soft); }
  .picked .soak { clip-path: circle(142% at var(--at)); transition-duration: 620ms; }
  .picked .wet { animation: wet 620ms var(--ease-out); }
  @keyframes wet { from { clip-path: circle(0 at var(--at)); opacity: 1; } to { clip-path: circle(142% at var(--at)); opacity: 0; } }
  .good .stain, .bad .stain { clip-path: circle(142% at var(--at)); transition-duration: 560ms; }
  .good .stain { background: var(--good-soft); }
  .bad .stain { background: var(--bad-soft); }
  .bubble {
    display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; font-size: var(--fs-sm); font-weight: 600;
    box-shadow: inset 0 0 0 1.5px var(--muted); transition: background-color 200ms, color 200ms;
  }
  .picked .bubble { background: var(--accent); color: var(--on-accent); box-shadow: none; }
  .good .bubble { background: var(--good); color: var(--surface); box-shadow: none; }
  .bad .bubble { background: var(--bad); color: var(--surface); }
  .text { min-width: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .good .icon { color: var(--good); }
  .bad .icon { color: var(--bad); }
  @media (prefers-reduced-motion: reduce) { .wet { display: none; } .soak, .stain { transition: none !important; } }
</style>
