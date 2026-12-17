// node design/logo/render.mjs -> design/logo/sheet.png (comparison sheet, rows A/B/C)
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const LIGHT = '#F4F5F7', DARK = '#121416', INK = '#16181D', INK_DARK = '#E9E6E1', SHEET = '#DDE0E6';
const read = (p) => readFileSync(join(dir, p), 'utf8');
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const render = (svg, w) => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render();
const png = (svg, w) => render(svg, w).asPng().toString('base64');
const img = (svg, w, x, y, size = w) =>
  `<image x="${x}" y="${y}" width="${size}" height="${size}" href="data:image/png;base64,${png(svg, w)}"/>`;

// Real pixels of the w×w render, each drawn as a (merged) rect scaled by k: no smoothing.
function sharp(svg, w, x, y, k) {
  const r = render(svg, w), px = r.pixels, out = [];
  for (let j = 0; j < w; j++) {
    let i = 0;
    while (i < w) {
      const o = (j * w + i) * 4, key = px.subarray(o, o + 4).join();
      let n = 1;
      while (i + n < w && px.subarray(o + n * 4, o + n * 4 + 4).join() === key) n++;
      if (px[o + 3]) out.push(`<rect x="${x + i * k}" y="${y + j * k}" width="${n * k}" height="${k}" fill="rgb(${px[o]},${px[o + 1]},${px[o + 2]})" fill-opacity="${(px[o + 3] / 255).toFixed(3)}"/>`);
      i += n;
    }
  }
  return out.join('');
}

const ROW_H = 274, TOP = 24, LEFT = 24;
const rows = ['a', 'b', 'c'];
let body = '';
rows.forEach((k, i) => {
  const y = TOP + i * ROW_H;
  const icon = read(`${k}/icon.svg`), fav = read(`${k}/favicon.svg`), lock = read(`${k}/lockup.svg`);
  body += `<text x="${LEFT}" y="${y + 120}" font-family="sans-serif" font-size="56" font-weight="700" fill="${INK}">${k.toUpperCase()}</text>`;
  let x = LEFT + 50;
  body += img(icon, 512, x, y + 8, 200); x += 212;                         // 512 master
  body += img(icon, 180, x, y + 8, 90); x += 102;                           // 180 apple (shown at 90)
  // 48 uses the master, 32 and 16 use the favicon variant; real size on top, 4x below
  for (const [w, s] of [[48, icon], [32, fav], [16, fav]]) {
    body += img(s, w, x, y + 8);
    body += sharp(s, w, x, y + 66, 4);
    x += Math.max(w * 4, 56) + 12;
  }
  // maskable preview: master cropped by a circle (safe zone = inner 80%)
  body += `<clipPath id="m${k}"><circle cx="${x + 45}" cy="${y + 53}" r="45"/></clipPath>
    <g clip-path="url(#m${k})"><rect x="${x}" y="${y + 8}" width="90" height="90" fill="${LIGHT}"/>${img(icon, 180, x, y + 8, 90)}</g>`;
  x += 102;
  // on light / on dark
  body += `<rect x="${x}" y="${y + 8}" width="90" height="90" rx="12" fill="${LIGHT}"/>${img(icon, 128, x + 13, y + 21, 64)}`;
  body += `<rect x="${x}" y="${y + 108}" width="90" height="90" rx="12" fill="${DARK}"/>${img(icon, 128, x + 13, y + 121, 64)}`;
  x += 102;
  // lockups on light and dark
  const lw = 230, lh = 69;
  body += `<svg x="${x}" y="${y + 8}" width="${lw}" height="${lh}" viewBox="0 0 560 168"><rect width="560" height="168" fill="${LIGHT}"/>${inner(lock)}</svg>`;
  body += `<svg x="${x}" y="${y + 88}" width="${lw}" height="${lh}" viewBox="0 0 560 168"><rect width="560" height="168" fill="${DARK}"/>${inner(lock).replace('fill="#16181D" d=', `fill="${INK_DARK}" d=`)}</svg>`;
  x += lw + 12;
  // fake browser tab strip: favicon at 16px beside "clinder"
  for (const [bg, strip, ink, dy] of [[LIGHT, '#CDD1D8', INK, 8], [DARK, '#2A2D32', INK_DARK, 108]]) {
    body += `<rect x="${x}" y="${y + dy}" width="170" height="86" fill="${strip}"/>
      <path d="M${x + 8} ${y + dy + 86}V${y + dy + 36}Q${x + 8} ${y + dy + 26} ${x + 18} ${y + dy + 26}H${x + 138}Q${x + 148} ${y + dy + 26} ${x + 148} ${y + dy + 36}V${y + dy + 86}Z" fill="${bg}"/>
      ${img(fav, 16, x + 20, y + dy + 39)}
      <text x="${x + 44}" y="${y + dy + 52}" font-family="sans-serif" font-size="13" fill="${ink}">clinder</text>`;
  }
});
const W = 1600, H = TOP * 2 + rows.length * ROW_H - 10;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${SHEET}"/>${body}</svg>`;
writeFileSync(join(dir, 'sheet.png'), new Resvg(sheet, { font: { loadSystemFonts: true } }).render().asPng());
console.log('sheet.png', W, 'x', H);
