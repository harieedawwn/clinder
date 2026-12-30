// Glass rim refraction (docs/DESIGN.md "Glass"). slop-ok: user asked
const RIM = 14
const BEND = 6 // px at the very edge

/** Displacement map for a rounded rect: red/green = direction, blue = how much of the rim shows. */
function map(w: number, h: number, radius: number): string {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(w, h)
  const r = Math.min(radius, w / 2, h / 2)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      const dx = Math.max(r - x - 0.5, x + 0.5 - (w - r), 0) * (x < w / 2 ? -1 : 1)
      const dy = Math.max(r - y - 0.5, y + 0.5 - (h - r), 0) * (y < h / 2 ? -1 : 1)
      const len = Math.hypot(dx, dy) || 1
      const k = Math.min(1, Math.max(0, 1 - (r - len) / RIM)) ** 2
      img.data[i] = 127.5 - (dx / len) * k * 127
      img.data[i + 1] = 127.5 - (dy / len) * k * 127
      img.data[i + 2] = k * 255
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}

let nextId = 0
/** Keeps a refraction filter sized to `node`; CSS uses it only while the tier is `lens`. Returns the cleanup. */
export function refract(node: HTMLElement, radius: number): () => void {
  const id = `lens-${nextId++}`
  const holder = document.createElement('div')
  holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
  document.body.append(holder)
  const build = () => {
    const w = node.offsetWidth
    const h = node.offsetHeight
    if (!w || !h) return
    holder.innerHTML = `<svg width="0" height="0" aria-hidden="true"><filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB">
      <feImage href="${map(w, h, radius)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="26" result="soft"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="near"/>
      <feDisplacementMap in="near" in2="map" scale="${BEND * 2}" xChannelSelector="R" yChannelSelector="G" result="bent"/>
      <feColorMatrix in="map" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="rim"/>
      <feComposite in="bent" in2="rim" operator="in" result="edge"/>
      <feMerge result="all"><feMergeNode in="soft"/><feMergeNode in="edge"/></feMerge>
      <feColorMatrix in="all" type="saturate" values="1.4"/></filter></svg>`
    node.style.setProperty('--lens', `url(#${id})`)
  }
  const watch = new ResizeObserver(build)
  watch.observe(node)
  return () => { watch.disconnect(); holder.remove() }
}
