// Offline support: register the service worker; a waiting new version is announced quietly, applied on request.
import { registerSW } from 'virtual:pwa-register'
import { toast } from '../ui/toast.svelte'

let update: (() => void) | null = null

/** A part of the app that is not kept offline would not load: no network, or this tab runs a version already replaced. */
export function partMissing(what: string): void {
  toast(`Chưa tải được ${what}`, { ms: 15000, action: { label: 'Tải lại', run: () => (update ? update() : location.reload()) } })
}

export function startPwa(): void {
  const apply = registerSW({
    onNeedRefresh() {
      update = () => void apply(true)
      toast('Đã có bản mới', { ms: 15000, action: { label: 'Tải lại', run: () => update?.() } })
    },
  })
}
