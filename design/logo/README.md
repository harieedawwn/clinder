# Logo options (not applied)

Live icons in `public/` are untouched. Pick one, then replace `public/icon.svg` and rerun `scripts/icons.mjs`.
Re-render the comparison: `node design/logo/render.mjs` → `sheet.png`. Lockup text is outlined Be Vietnam Pro 600 (paths, no font needed).

## A — Tab
- Idea: ink index-card silhouette with one raised divider tab on a highlighter-yellow tile; the "c" is cut out of the card.
- Good: one flat shape, strong contrast, reads at 16px (`favicon.svg` has a bigger card and thicker "c").
- Weak: the tab-plus-card outline can read as a folder; the "c" opening gets thin below 16px.

## B — Bút dạ cl
- Idea: geometric "cl" (round-capped strokes) with one tilted `--mark` swipe behind; on paper (`--surface` white) because ink on white has the highest contrast at 16px (about 17:1).
- Good: the only option that spells the name; works in the circle crop and on dark.
- Weak: white tile has little edge against the light page; at 16px the swipe is a faint smudge and "c" and "l" nearly touch (`favicon.svg` thickens the strokes).

## C — Chồng thẻ
- Idea: three flat index cards stepped diagonally on an ink tile (blue, grey, white) with a highlighter bar on the front card. Icon and favicon are the same design; the icon is scaled to 82% to stay in the maskable safe zone.
- Good: closest to the desk metaphor; the stack stays readable at 16px.
- Weak: no letter in it, so the "c" idea is not delivered; at 16px the white card on a light tab can look like a box.
