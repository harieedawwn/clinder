<script lang="ts">
  // "Hôm nay" strip: the "Làm tiếp" card of the most recent unfinished attempt. Renders nothing when there is none.
  import { go } from '../../state/router.svelte'
  import type { SetEntry } from '../../state/library.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import { startOptions } from '../../state/session.svelte'
  import { findResume, type Resume } from './resume'

  let { entries }: { entries: SetEntry[] } = $props()

  let resume = $state<Resume | null>(null)
  $effect(() => {
    void findResume(entries).then((r) => (resume = r))
  })

  function go_on() {
    if (!resume) return
    startOptions.fresh = false
    go(`/play/${resume.entry.id}`)
  }
</script>

{#if resume}
  <section class="today" aria-label="Hôm nay">
    <h2>Hôm nay</h2>
    <div class="strip">
      <IndexCard plain class="resume">
        <div class="in">
          <div class="txt">
            <p class="kicker">Làm tiếp · {resume.label}</p>
            <p class="title">{resume.entry.title}</p>
            <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={resume.total} aria-valuenow={resume.pos}>
              <span style="width:{Math.round((resume.pos / resume.total) * 100)}%"></span>
            </div>
            <p class="count num">{resume.pos} / {resume.total}</p>
          </div>
          <Button variant="primary" icon="next" onclick={go_on}>Tiếp tục</Button>
        </div>
      </IndexCard>
    </div>
  </section>
{/if}

<style>
  .today { margin-bottom: 28px; }
  h2 { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); margin-bottom: 10px; }
  .strip { display: grid; grid-template-columns: minmax(0, 420px); }
  .strip > :global(*) { min-width: 0; }
  .in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; }
  .txt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; }
  .kicker { font-size: var(--fs-xs); color: var(--muted); font-weight: 600; }
  .title { font-weight: 600; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .bar { height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); }
  .count { font-size: var(--fs-xs); color: var(--muted); }
  @media (max-width: 380px) { .in { grid-template-columns: minmax(0, 1fr); } }
</style>
