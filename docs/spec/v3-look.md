# clinder v3 — look, motion, app cleanup

Decided with the user 2026-12-30. Taste reference: `docs/ref/gu/` (README first, then anh/, icon/bang-icon.png,
logo/khoi-1024.png). Don't copy Noteri; keep its spirit: solid icons, obvious selected states, previews before choosing,
warm paper ground, one strong detail, fast and stable. User's words: "hiện tại khá ok nhưng chuyên nghiệp và nhàm chán quá";
wants it premium, sang, calm, inviting to study. No UI sound effects.

## 1. Concept: "Lụa và mực" (silk and ink)
- Content is the hero; chrome recedes. One thing stands out per screen. Beauty from light, depth and motion, not decoration.
- **Background**: a pre-rendered silk image (soft folds, light from the top-right, fading to a clean reading area bottom-left),
  2 themes (light: warm ivory silk; dark: charcoal silk with a cool sheen), tinted per palette. Shipped as WebP (≤ 60 KB each),
  `position: fixed` layer, costs nothing while scrolling. Generate it once with a script (shader/canvas render or Blender)
  and commit the images + the script. Taste gate also shows an "ink wash" alternative (gu anh/04–05) for the user to pick.
  No grid, dots, ruled lines, noise or blobs.
- **Colour**: keep clinder's identity (ink blue + highlighter yellow), refined:
  warm paper ground (≈ gu `--bg #F7F5F0`), near-black ink, a deeper "wet ink" blue (≈ OKLCH .42 .19 268, own value),
  yellow reserved for correct/progress, muted flat second colours for subjects (clay, teal, olive, ochre, plum).
  Dark mode designed, not inverted. Contrast ≥ 4.5:1 body text, both themes.
- **Icons**: Phosphor, fill weight (MIT, already licensed in docs/ref/gu/icon). One flat colour per icon; colour carries meaning.
  ~24 px in 44–48 px targets. Replace the current set everywhere.
- **Type**: keep Be Vietnam Pro / Lora unless the taste gate shows a clearly better Vietnamese-complete pairing. Denser views
  may use smaller text (user likes seeing more content).
- **Glass** (user: "liquid glass mức vừa, không dởm, không gradient, cảm giác sang, mượt mọi thiết bị"):
  only on floating layers: mode picker sheet, settings sheet, menus, toolbars, dialogs. Never behind question text.
  Recipe: opaque-enough tint (light ≈ 72–80% surface, dark ≈ 60–70%) + `backdrop-filter: blur(24–32px) saturate(140%)`,
  a 1 px inner rim light (top edge lighter, bottom edge darker, both alpha of ink/white, NOT a gradient fill), a soft layered
  neutral shadow. Chromium only: a subtle SVG `feDisplacementMap` edge refraction (≤ 6 px band at the rim) — progressive
  enhancement. Performance tiers: `prefers-reduced-transparency` or a slow first-frames probe (median frame > 20 ms) →
  solid surface, no blur. Max 2 glass layers on screen at once.
- **Logo**: remove the "clinder" wordmark with underline everywhere (TopBar keeps the icon + plain name text if needed,
  no underline). App icon: the 3 cards stepped closer together, rendered with light and depth like gu `khoi-1024.png`
  (slightly curved card faces, light turning inside the gaps between cards, thin rim, soft shadow); vector edges, only soft
  things as bitmap. Taste gate shows 3 variants on one sheet (large, app icon, 32, 16, on light/dark).

## 2. Motion language (every interaction animates; signature ones are creative)
Principles: motion explains space (things open from where you touched and return there), is interruptible and reversible,
follows the finger 1:1 when dragged with spring release, frequent actions are short (≤ 200 ms), rare moments perform.
Tools: View Transitions API (same-document) with a FLIP fallback, CSS springs via `linear()` easing, transform/opacity/
clip-path only, `prefers-reduced-motion` → crossfades only.
Signature transitions:
1. Set card morphs into the mode picker sheet (shared element: card surface → sheet, title flies to its new spot).
2. Mode tile morphs into the session screen.
3. Choosing an answer: ink spreads from the tap point (clip-path circle) and fills the whole row.
4. Next question: the old card slides away like a turned sheet; the new one lands one beat later.
5. Theme switch: new theme spreads as a circle from the toggle.
6. Result: score rolls like an odometer; the wrong questions are dealt in with a short stagger.
Everything else: popovers grow from their trigger; sheets with drawer curve; list changes with FLIP; buttons press .97.

## 3. Screens and cleanup
- Remove: Thử thách (all three games, src/views/Challenge, src/games/shared stays only if Xếp khối uses it), "Ôn câu cần ôn"
  mode, Dễ/Khó (SRS rating) on flash cards and the due-review machinery that only served them.
- Flash cards: flip; swipe right = nhớ, swipe left = chưa nhớ → those return once at the end of the same session. No long-term
  schedule.
- Mode picker: square tiles in a 2×2 / 3×2 grid, each tile with a tiny live preview of that mode (gu: "seeing a real preview
  before choosing"; shape tells the kind). Selected state obvious: tint + ring. Options as large switches/segmented controls;
  the long "Phần" list collapses into one "Tất cả phần" control opening its own sheet.
- The 64-tick progress strip goes. Instead one meaningful line + one action, e.g. "Lần trước 8,5/10 · 6 câu sai" with
  "Làm lại 6 câu sai". Nothing shown before the first attempt.
- Answer key (Key/Read views): no thin highlighter strip. Correct option = full-width row with a soft tint, its letter bubble
  filled like an answer sheet, a solid check icon; explanation in a calm block below. Taste gate shows 3 styles.
- "Đọc bài" becomes **"Lướt đề"**: each question with its answer covered; tap to reveal (self-check, no scoring);
  "Lật hết"; filter "Câu hay sai"; search; keeps In đề / In đáp án.
- Settings: grouped into a few square/rounded groups like gu anh/06, large controls, previews where a setting changes looks.
