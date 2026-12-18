// The built-in sample set (public/samples/): opened as a shared set, so it is not saved until the user saves it.
import { toast } from '../ui/toast.svelte'

export async function openSample(): Promise<void> {
  const base = import.meta.env.BASE_URL
  try {
    const index = (await fetch(`${base}samples/index.json`).then((r) => r.json())) as { file: string }[]
    const text = await fetch(`${base}samples/${index[0].file}`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    const { encodeShare } = await import('../core/share')
    location.hash = `#s=${encodeShare(text)}`
  } catch {
    toast('Không mở được bộ mẫu. Hãy kiểm tra mạng rồi thử lại.')
  }
}
