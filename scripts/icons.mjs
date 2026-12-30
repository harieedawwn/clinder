// Draws the app icon "Bậc" → public/icon.svg, favicon.svg (the cut for 16–32 px) and the PNG app icons
// (run: node scripts/icons.mjs). Edges are vectors; only shadows are blurred. Outputs are committed.
import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const out = new URL('../public/', import.meta.url)

// The two cards behind: [crease, body, open edge, rim light], middle card first: honey, then fired clay.
const tone = { mid: ['#5A3500', '#D99A1E', '#FFD352', '#FFF0B8'], back: ['#2A0F08', '#93402A', '#DB7A56', '#FFC7A6'], flat: ['#FFCB42', '#D06A47'] }

const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')
const linear = (id, [x1, y1, x2, y2], list) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`
const blur = (id, sd) => `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${sd}"/></filter>`
const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs}</defs>${body}</svg>\n`
const write = (name, text) => writeFileSync(new URL(`${name}.svg`, out), text)
const ground = (fill) => `<rect width="512" height="512" rx="114" fill="${fill}"/>`

// Three cards one small step apart; every step catches the light on its open edge and falls dark in the crease.
const S = 268, R = 46, x0 = 92, y0 = 152, d = 30
const card = (i) => `x="${x0 + d * i}" y="${y0 - d * i}" width="${S}" height="${S}" rx="${R}"`
const lit = (i, [crease, body, open, rim]) => linear(`g${i}`, [x0 + d * i + S - 190, y0 - d * i + 190, x0 + d * i + S, y0 - d * i], [[0, crease], [0.4, body], [0.78, open], [1, rim]])
const defs = linear('bg', [96, 0, 416, 512], [[0, '#26272D'], [1, '#0F1013']]) + lit(1, tone.mid) + lit(2, tone.back)
  + linear('face', [x0, y0, x0 + S, y0 + S], [[0, '#FFFFFF'], [0.55, '#FCFAF6'], [1, '#EAE3D8']])
  + linear('mark', [x0 + 52, 0, x0 + 216, 0], [[0, '#FFD84E'], [1, '#FFE68C']]) + blur('s', 20) + blur('t', 7)
  + `<clipPath id="c1"><rect ${card(1)}/></clipPath><clipPath id="c2"><rect ${card(2)}/></clipPath>`
const shade = (i) => `<g clip-path="url(#c${i + 1})"><rect ${card(i)} fill="#0C0805" opacity=".5" filter="url(#t)"/></g>`
write('icon', svg(defs, ground('url(#bg)')
  + `<rect x="${x0 + 10}" y="${y0 + 26}" width="${S + 20}" height="${S - 6}" rx="${R}" fill="#000" opacity=".5" filter="url(#s)"/>`
  + `<rect ${card(2)} fill="url(#g2)"/>` + shade(1) + `<rect ${card(1)} fill="url(#g1)"/>` + shade(0)
  + `<rect x="${x0 + 1}" y="${y0 + 5}" width="${S}" height="${S}" rx="${R}" fill="#B9AD9C"/><rect ${card(0)} fill="url(#face)"/>`
  + `<rect x="${x0 + 52}" y="${y0 + 164}" width="164" height="52" rx="26" fill="url(#mark)"/>`))
write('favicon', svg('', ground('#16171B')
  + `<rect x="184" y="56" width="272" height="272" rx="48" fill="${tone.flat[1]}"/><rect x="118" y="108" width="288" height="288" rx="50" fill="${tone.flat[0]}"/>`
  + `<rect x="56" y="164" width="292" height="292" rx="50" fill="#fff"/><rect x="112" y="332" width="180" height="68" rx="34" fill="#FFD84E"/>`))

const master = readFileSync(new URL('icon.svg', out), 'utf8')
// Maskable: full-bleed dark ground, artwork scaled into the 80% safe zone. Apple applies its own corner mask.
const maskable = master.replace('rx="114" fill="url(#bg)"/>', 'rx="0" fill="url(#bg)"/><g transform="translate(51.2 51.2) scale(.8)">').replace('</svg>', '</g></svg>')
const apple = master.replace('rx="114" fill="url(#bg)"', 'rx="0" fill="url(#bg)"')
for (const [name, art, size] of [['icon-192.png', master, 192], ['icon-512.png', master, 512], ['icon-maskable-512.png', maskable, 512], ['apple-touch-icon.png', apple, 180]]) {
  const png = new Resvg(art, { fitTo: { mode: 'width', value: size } }).render().asPng()
  writeFileSync(new URL(name, out), png)
  console.log(name, png.length)
}
