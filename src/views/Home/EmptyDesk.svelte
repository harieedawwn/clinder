<script lang="ts">
  // First run (docs/spec/ui-refresh.md §A): the three-step flow on one card.
  import { copyText, downloadText } from '../../lib/clipboard'
  import { fetchGuide } from '../../lib/guide'
  import { openSample } from '../../lib/sample'
  import { startWithClipboard, startWithFile, startWithZip } from '../../lib/ingest'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import { toast } from '../../ui/toast.svelte'

  let { hot = false }: { hot?: boolean } = $props()

  let guide = $state('')
  $effect(() => {
    void fetchGuide().then((t) => (guide = t), () => {})
  })

  async function copy() {
    if (await copyText(guide)) toast('Đã sao chép')
    else toast('Không sao chép được. Hãy dùng Tải tệp.')
  }
</script>

<div class="wrap" class:hot>
  <IndexCard class="tilt" {hot} tabs={[{ label: 'Tạo bộ đầu tiên' }]}>
    <ol>
      <li>
        <span class="stamp num" aria-hidden="true">1</span>
        <div class="step">
          <h2>Lấy hướng dẫn cho AI</h2>
          <div class="row">
            <Button icon="file" disabled={!guide} onclick={() => downloadText('clinder-guide.md', guide)}>Tải tệp</Button>
            <Button icon="copy" disabled={!guide} onclick={copy}>Sao chép</Button>
          </div>
        </div>
      </li>
      <li>
        <span class="stamp num" aria-hidden="true">2</span>
        <div class="step">
          <h2>Gửi cho AI kèm tài liệu</h2>
          <p class="muted">ChatGPT, Gemini, Claude, Grok…</p>
          <div class="row"><Button icon="copy" onclick={() => go('/guide')}>Sao chép lời nhắn</Button></div>
        </div>
      </li>
      <li>
        <span class="stamp num" aria-hidden="true">3</span>
        <div class="step">
          <h2>Dán kết quả vào đây</h2>
          <button class="paste press" onclick={() => void startWithClipboard()}>Dán nội dung vào đây</button>
          <div class="row"><Button variant="quiet" icon="file" onclick={() => void startWithFile()}>Mở tệp .txt</Button>
            <Button variant="quiet" icon="file" onclick={() => void startWithZip()}>Mở tệp .zip</Button></div>
          <div class="row"><Button variant="quiet" icon="eye" onclick={() => void openSample()}>Xem bộ mẫu</Button></div>
        </div>
      </li>
    </ol>
  </IndexCard>
</div>

<style>
  .wrap { max-width: 560px; margin: 4vh auto 0; --tilt: -1deg; }
  .wrap.hot :global(.tilt) { transform: none; }
  ol { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); }
  li:first-child { padding-top: 4px; }
  li:last-child { border-bottom: 0; padding-bottom: 4px; }
  .stamp {
    display: inline-grid; place-items: center; width: 24px; height: 24px; border: 1.5px solid var(--ink); border-radius: 50%;
    font-size: var(--fs-sm); font-weight: 600;
  }
  .step { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; }
  h2 { font-size: var(--fs-lg); font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  .muted { color: var(--muted); font-size: var(--fs-sm); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .paste {
    display: block; width: 100%; min-height: 120px; padding: 14px; border: 1px solid var(--line); border-radius: var(--r-ctl);
    color: var(--muted); font-size: var(--fs-md); text-align: left; background: var(--raised);
  }
  @media (hover: hover) { .paste:hover { border-color: var(--muted); } }
  @media (max-height: 500px) { .wrap { margin-top: 12px; } }
</style>
