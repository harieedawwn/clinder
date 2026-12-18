// Tap a picture in content → full-screen view (the browser handles pinch-zoom). Plain DOM, no component.
export function openPicture(e: Event): void {
  if (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ') return
  const img = (e.target as HTMLElement | null)?.closest?.('.pic img') as HTMLImageElement | null
  if (!img) return
  e.preventDefault()
  const veil = document.createElement('div')
  veil.className = 'lightbox'
  veil.setAttribute('role', 'dialog')
  veil.setAttribute('aria-label', 'Xem ảnh')
  const big = document.createElement('img')
  big.src = img.src
  big.alt = img.alt
  veil.append(big)
  const close = () => {
    veil.remove()
    removeEventListener('keydown', onKey)
  }
  const onKey = (k: KeyboardEvent) => k.key === 'Escape' && close()
  veil.addEventListener('click', close)
  addEventListener('keydown', onKey)
  document.body.append(veil)
}
