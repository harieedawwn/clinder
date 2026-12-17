# Embeds — figures, mind maps, graphs drawn by the app

Why: users asked AIs for HTML to get figures and interactive content. HTML costs many tokens, breaks often and looks
different every time. Instead the AI writes a **tiny declarative block** and clinder draws it, always in the app's
style. The AI never computes pixels, never writes SVG/HTML.

## 1. Syntax (shared by all embeds)

```
::: <name> [attr ...]
<body lines>
:::
```

- Opener: a line `:::` + optional spaces + name (+ attrs), at most 3 leading spaces. Closer: a line that is exactly `:::`.
- Inside the body nothing is parsed by the block parser (no `+ - = ?? !! >>>` roles). This matters: mind maps use `- `.
- Allowed anywhere markdown content is allowed: question prompt, `note`, `essay`/`flash` answer (after `>>>`),
  explanation (`?? ::: geo` on the `??` line; following body lines need no `??` until `:::`).
- Leniency (warn, never block saving):
  - Missing closer → embed ends before the next `--- ` header, `## ` section or EOF (`W_EMBED_UNCLOSED`).
  - AI used a code fence instead: ```` ```geo ```` … ```` ``` ```` (or `~~~`) with a known embed name → treated as the embed
    (`W_EMBED_FENCE`). Pre-processing step 2 of FORMAT.md (outer fence stripping) must not treat such inner fences as
    the end of the outer block: when scanning for the outer fence, skip over fences whose language is an embed name.
  - Unknown name → render the body as a plain code block, warn `W_EMBED_UNKNOWN`.
  - Body errors (bad command, undefined point, unparsable function) → warning with the **absolute source line**,
    included in the copied error report; the figure still draws what it can and shows a one-line note
    "Hình có lỗi ở dòng N" under it. Never throw.
- Names are case-insensitive; Vietnamese aliases without diacritics are accepted (table below). Canonical names are English.

| name | aliases | draws |
|---|---|---|
| `mindmap` | `so-do-tu-duy`, `sodo`, `mm`, `map` | collapsible mind map |
| `geo` | `hinh`, `hinh-hoc`, `figure`, `fig` | plane and solid geometry |
| `plot` | `do-thi`, `graph`, `ham-so` | function graphs, data points |
| `bbt` | `bang-bien-thien`, `variation`, `bxd`, `bang-xet-dau`, `sign` | variation / sign tables |
| `chart` | `bieu-do` | bar, stacked, line, area, pie, combo |
| `timeline` | `moc`, `dong-thoi-gian`, `nien-bieu` | dated events |
| `flow` | `quy-trinh`, `chuoi`, `so-do-khoi` | arrows between boxes (processes, reaction chains) |

Inline addition (all markdown, not an embed): `==text==` renders as a highlighter `<Mark>` (single line spans; multi-line is
already handled by Mark). Use it for key terms in notes.

## 2. Architecture

- `src/core/embeds/<name>.ts` — pure: `parse(lines: string[], attrs: Attrs, line0: number) → { model, issues }`. Unit tested,
  including every example in this file and in the guide.
- `src/core/embeds/index.ts` — registry: canonical name, aliases, parse. `findEmbeds(text)` → spans with line numbers.
  `parse.ts` calls it for every content field so issues show in the editor with line numbers.
- `src/embeds/<Name>.svelte` — renderer, lazy `import()` per embed (not in the initial bundle). The standalone
  `player.html` inlines them (check the size: target +60 KB max for all embeds together).
- `src/embeds/registry.ts` — name → loader. Adding an embed = core parser + component + 1 line in each registry + guide example + test.
- Rendering path: `render/markdown.ts` replaces each embed with `<div class="embed" data-embed="k"></div>` before marked;
  DOMPurify keeps `data-embed`; `Rich.svelte` mounts the component into each placeholder (svelte `mount`) and unmounts on
  destroy. Text inside embeds goes through Svelte text nodes or `toHtml` (sanitised); never `{@html}` of raw body text.
- Math inside embeds (`$…$`, `\ce{}`): mind map, flow, timeline nodes render inline rich text; `bbt` cells are math by
  default; `geo`/`plot` labels are plain text with light parsing (`A'`, `A_1`, `x_0` → subscript, `'` kept).
- Every SVG uses `viewBox` + `width: 100%`, height capped (see each embed), `role="img"` + `aria-label` from caption or
  a generated summary. Tap/click on a figure opens it in a fullscreen sheet (pinch zoom = native, `touch-action: pinch-zoom`).
- Colours only from tokens: lines `--ink`, secondary `--muted`, hidden/guide lines `--muted` dashed, fills
  `color-mix(in oklab, var(--accent) 16%, transparent)`, highlight `--mark`. Works in all 5 themes incl. Đêm.
  Stroke 1.6px (scaled with `vector-effect: non-scaling-stroke`), dash `5 4`, dots r 2.6. No shadows, no gradients.

## 3. `mindmap`

Body = one optional root line, then an outline.

```
::: mindmap
Bài 8: Mô tả sóng
- Khái niệm và phân loại
  - Sóng ngang: phần tử dao động ==vuông góc== với phương truyền sóng
  - Sóng dọc: phần tử dao động trùng với phương truyền sóng
- Các đại lượng đặc trưng
  - Bước sóng $\lambda$
    - Định nghĩa: quãng đường sóng truyền trong một chu kì
    - Công thức: $\lambda = vT = \dfrac{v}{f}$
  - Tần số $f$: $f = \dfrac{1}{T}$, đơn vị Hz
:::
```

Parsing (lenient):
- Root = first line that is not a list item. No root line → root label is the enclosing section title, else "Sơ đồ".
- Items: markers `-`, `*`, `+`, `•`, `1.`, `1)`; tabs = 4 spaces. Depth via an indent stack (pop while indent ≤ top), so 2- or
  4-space indents and uneven indents all work. Markdown headings `#`/`##`/`###` inside the body are also accepted as depth 1/2/3.
- `Label: detail` (label ≤ 7 words, no `$` in the label) → label shown semibold. These nodes also become auto-flashcards
  (`cardsFromMindmap(model)` in core: front = `Root › … › Label`, back = detail).
- Block sugar: `--- mindmap` (aliases as above) = a note whose whole body is a mind map (no `:::` needed).

Rendering (look: calm version of docs/spec/ref/mindmap-*.jpg, which are NotebookLM maps the user likes):
- **Tree view** (default when the container is < 720px wide): vertical outline. Root = filled card (`--ink` bg, `--bg` text,
  r 8). Depth 1 = surface card with 3px left bar in `--accent`. Deeper = plain text rows. Connectors: 1.5px `--line`
  elbows (rounded 6px) from the parent's left edge. Text wraps; nothing overflows at 360px.
- **Map view** (container ≥ 720px, and always in fullscreen): horizontal tree like the references: root on the left,
  children to the right, cubic-bezier connectors, nodes r 8, max width 300px with wrapping, column gap 56px, row gap 10px.
  Pure layout function `layoutTree(model, sizes)` (tidy tree: leaves stacked, parent centred on its children) in
  `src/core/embeds/mindmapLayout.ts`, tested. Sizes are measured once with `ResizeObserver` after fonts load.
  Container scrolls natively both ways (no custom pan code); zoom buttons − / 100% / + scale the inner canvas with
  `transform` and resize a sizer element so scrolling stays correct.
- Collapse: every node with children has a 24px toggle (44px hit area) showing the hidden child count when collapsed.
  Initially expanded to depth 2 (all if ≤ 25 nodes). Toolbar (small, top-right of the embed): Mở hết · Thu gọn · Che chữ ·
  Toàn màn hình.
- **Che chữ** (recall mode): every node except root and depth 1 shows a `--mark` bar the width of its text; tap to reveal,
  long-press/right-click hides again; a counter "Đã mở 4/23". Reduced motion: no reveal animation.
- Motion: expand/collapse fades + translates children 6px (transform/opacity only, 160ms).

## 4. `geo` — plane and solid geometry

One command per line. `//` comments. Numbers accept `2,5` and `2.5`, fractions `1/3`.

```
::: geo
solid tetra A B C D
M = on A B 1/3
E = mid B D
F = on A C 0.4
K = on C D 0.6
poly M F K E fill
caption Hình 3
:::
```
(should look like docs/spec/ref/geo-tetra-section.png: BD and the section edges inside the solid dashed automatically)

Points
| command | meaning |
|---|---|
| `A (x, y)` · `A = (x, y)` · `A = (x, y, z)` | free point (2D or 3D) |
| `M = mid A B` | midpoint |
| `M = on A B t` | A + t·(B − A); t may be `1/3`, `0.25`, `2` (beyond B) |
| `H = foot A B C` | foot of the perpendicular from A to line BC (2D and 3D) |
| `I = inter A B C D` | intersection of lines AB and CD (3D: closest point if skew, warn) |
| `G = centroid A B C` · `O = circum A B C` · `I = incenter A B C` | triangle centres |
| `D = par A B C` | D completes parallelogram ABCD (D = A + C − B) |

Solids (create named vertices with good default 3D coordinates; letters given by the AI, in this order)
| command | solid |
|---|---|
| `solid tetra A B C D` | tetrahedron, A on top |
| `solid pyramid S A B C D [base=square\|rect\|para\|trap] [foot=center\|A]` | quadrilateral pyramid; `foot=A` puts S above A (SA ⊥ đáy) |
| `solid pyramid S A B C [foot=center\|A\|mid:BC]` | triangular pyramid |
| `solid prism A B C A' B' C' [oblique]` | triangular prism (right by default) |
| `solid box A B C D A' B' C' D' [cube]` | cuboid / cube |
| `solid cone S O r` · `solid cylinder O O' r` · `solid sphere O r` | round solids (ellipse base, back half dashed) |

Drawing
| command | draws |
|---|---|
| `seg A B` · `seg A B C D` (polyline) · `seg A B, C D` | segments |
| `line A B` · `ray A B` | line extended 15% past both ends · ray |
| `poly A B C [fill\|fill=mark]` | polygon, optional soft fill |
| `circle O r` · `circle O A` · `circle A B C` | by radius · through A · circumcircle |
| `angle A B C [n]` | arc at B (n = 1–3 arcs) |
| `right A H B` | right-angle square at H |
| `tick A B [n]` | equal-length ticks on AB |
| `axes` | Ox, Oy with arrows (2D) |
| `caption <text>` | caption under the figure |

Flags on any drawing line: `dash`, `solid` (override auto visibility), `thick`, `accent` (draw in `--accent`).
Point options: `hide M` (no label, no dot), `nodot` attr on the embed (labels only).

Rules the renderer applies (the AI never thinks about them):
- Projection for 3D: oblique (cavalier) like Vietnamese textbooks: depth axis at 45° scaled 0.5 (`view k=0.5 angle=45`
  overridable). Tune preset coordinates so `solid tetra A B C D` looks like the reference image, `pyramid` with square
  base looks like a standard textbook S.ABCD (A front-left, B front-right, C back-right, D back-left, so AD, DC and SD
  come out dashed by the visibility rule), `box` like a textbook cube (ABCD bottom, A' above A).
- Visibility: preset faces carry outward orientation; a face is front-facing when its projected signed area is positive.
  Solid edge → solid line if at least one adjacent face is front-facing, else dashed. User segment/polygon edge → solid if
  both endpoints lie on one common front face (3D plane test + inside polygon, eps 1e-6), else dashed. `dash`/`solid` override.
- Fit: bounding box of everything drawn + labels → viewBox with 8% padding; height ≤ 340px in a card (phones ≈ 260px).
- Labels: italic serif (`'Times New Roman', 'Noto Serif', Lora, serif`), 15px at 100%; placed 12px from the point in the
  direction away from the mean of its connected points (fallback: away from the figure centroid), try 8 directions to avoid
  overlapping lines/labels.
- 2D and 3D can't mix in one figure (warn, treat missing z as 0).

## 5. `plot` — function graphs

```
::: plot
y = x^3 - 3x + 1
y = 2x - 1 dash
x: -3 .. 3
y: -2 .. 4
point (1, -1) "CT" proj
point (-1, 3) "CĐ" proj
asym x = 2
:::
```

- Function lines: `y = <expr>` (several allowed), optional domain `[a, b]` at the end, flags `dash`, `accent`.
  Variables follow `axes`: `axes t x` (or `axes "t (s)" "x (cm)"`) makes `x = 5cos(2t)` plot over t.
- Expression parser (own recursive descent, **no eval/Function**): numbers, `pi`, `e`, `+ - * / ^`, parentheses,
  implicit multiplication (`2x`, `3(x+1)`, `x(x-1)`, `2sin(x)`), functions `sqrt cbrt abs sin cos tan cot ln log exp`,
  `log(a, x)`. Also tolerate LaTeX the AI may write: `\frac{a}{b}` `\dfrac` `\sqrt{…}` `\sqrt[3]{…}` `\sin` `\cos` `\ln`
  `\cdot` `\left(` `\right)` `{}` grouping, `²`/`³`.
- `x: a .. b` / `y: c .. d` ranges (default: x −5..5, y auto from samples clipped to a sane range).
- `point (a, b) "label" [proj]` dot + label; `proj` draws dashed lines to both axes with the coordinate values.
- `asym x = a` / `asym y = b` dashed asymptote lines. `data (0,0) (1,2) (2,4) [line|dots]` measured data.
- Sampling: 400 samples per curve, refine near steep parts, break the path where the function jumps across the range
  (asymptotes) or is undefined.
- Axes: arrows, `O`, axis names, ticks at a nice step with labels (Vietnamese decimal comma: `0,5`). `grid` flag adds
  a faint dotted grid. Height ≤ 320px; aspect from ranges, clamp 0.5–1.6.

## 6. `bbt` — variation and sign tables

```
::: bbt
x: -inf, -1, 1, +inf
y': +, 0, -, 0, +
y: -inf, 3, -1, +inf
:::
```

- Rows `name: cells`, separated by `,` or `|` (`|` wins if present). First row = the variable row (n points).
- Sign rows (cells from `+ - 0 || ` and blanks): either 2n−1 cells (ends included) or 2n−3 (ends omitted, padded blank).
  `||` = undefined (double bar through the whole table at that x).
- Last non-sign row = function row: n values; at a `||` point write `a || b` (left limit, right limit).
- Arrows go up on `+` intervals and down on `-`. A value sits at the top when an arrow arrives going up or leaves going
  down, else at the bottom; ends follow their only neighbour interval.
- Cells render as math (`-inf`, `+inf`, `\infty`, `∞` → `-\infty`/`+\infty`; `1/2` stays as typed; `\frac` OK).
- `bxd`/`sign` alias: sign rows only, no arrows. Several sign rows allowed (bảng xét dấu tích/thương).
- Table width fits the container; at 360px with 4 points it must not overflow (shrink font to 0.85em before scrolling).

## 7. `chart`

```
::: chart bar
title: Diện tích và sản lượng lúa
unit: nghìn ha | triệu tấn
cols: 2010 | 2015 | 2020 | 2022
Diện tích: 7489 | 7828 | 7279 | 7108
Sản lượng: 40,0 | 45,1 | 42,8 | 42,7 | line right
:::
```

- Types on the opener: `bar` (grouped columns), `stacked`, `percent` (100% stacked), `line`, `area` (biểu đồ miền,
  stacked %), `pie` (one pie per data row; `cols` are the slices), `hbar`. Combo = series flags `line` and `right`
  (second axis, its unit = second `unit` part).
- Cells split by `|` or `;` (or tab). Only if neither appears, split by `, ` (comma + space) so `40,0` stays a number.
  Numbers: comma or dot decimal; no thousand separators (warn if a value looks like `7.489`).
- Flags: `values` (print values on bars/points), series flags `line`, `right`, `dash`.
- Palette: 6 series colours derived from theme tokens, checked for contrast in all 5 themes (load the dataviz skill).
  Legend under the chart, wraps. Height ≤ 300px. Axis numbers with Vietnamese formatting (`7 489`, `42,8`).

## 8. `timeline`

```
::: timeline
1858 | Pháp nổ súng xâm lược Đà Nẵng
1884 | Hiệp ước Patơnốt
19/8/1945 | Tổng khởi nghĩa giành chính quyền ở Hà Nội
1945 – 1954 | Kháng chiến chống thực dân Pháp
:::
```
- `date | text` (also `date: text` or `- date: text` when the date part looks like a date/year/range).
- Vertical list: date column (tabular figures, right-aligned, `--muted` semibold), 2px line with dots, text in rich inline.
  Ranges get a bracket line instead of a dot. Works at 360px.

## 9. `flow`

```
::: flow
Tinh bột -[enzim]-> Glucozơ -[lên men]-> Etanol
Etanol -> Axit axetic
:::
```
- Each line is a chain `A -> B -> C`; edge label `A -[label]-> B`; also accept `→` `=>`. Nodes are identified by their
  exact text (trimmed); text may contain `$…$`/`\ce{}`.
- Layout: layered (longest-path rank, 2 barycenter passes), top→down; left→right when the container is wide and there
  are ≤ 4 ranks. Back edges (cycles) drawn as curved arrows. Nodes r 8 surface cards; arrows `--ink` with small heads.

## 10. Test fixtures

Each embed has `src/core/embeds/<name>.test.ts` covering: every example above, the lenient variants (no closer, fence
form, aliases, Vietnamese decimals, AI LaTeX in `plot`), and bad input producing line-numbered issues without throwing.
Visual check (Playwright, docs/spec/notes.md has the recipe): one page with all examples at 360px and 1280px, in Sáng and Đêm.
