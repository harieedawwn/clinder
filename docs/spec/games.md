# Games v2: Thử thách (3 new games) + Xếp khối

Source: GDD from Gemini acc 2 (interview with the user, 2026-12-18), filtered by the manager. The current app UI stays;
only the games change. The user's brief: familiar, proven mechanics; relaxing, never feels like homework; beautiful motion,
sound and colour — calm by default, but effects may use colour boldly when the moment calls for it.

## 0. Manager changes to the GDD (and why)
- No per-option explanation field: the format already has one `explain` per item and AIs write it well; a per-option schema
  would bloat the guide. After an answer, show `explain` and mark the chosen wrong option.
- Timed stages use only one-tap kinds (mcq, tf). Order/group take too long for a 15 s timer.
- Rút thẻ drops match items (1 pair per turn feels empty).
- Xếp khối stage thresholds are fixed, not scaled by set length (puzzle skill has nothing to do with set size).
- Xếp khối run is autosaved: phones kill background tabs, and losing a run to a phone call feels unfair. Only "Bỏ lượt"
  or choosing another set resets it.
- Upgrade "Xóa góc" became "Xóa mép" (every row touches a corner, so the original rule was meaningless).

## 1. Shared question card (used by all 4 games)
- Kinds a game may draw are listed per game; flash cards are never turned into questions.
- "Gợi ý" button when the item has `hint`; using it halves the points for that item.
- After answering: response < 80 ms. Correct: highlighter fill behind the option + pen-tick sound. Wrong: 2 px horizontal shake
  (120 ms), the chosen option gets a light red ink strike, the correct one is highlighted. The `explain` panel slides open
  under the question (never covers it); timers pause; one tap anywhere continues.
- Every answer updates the set's progress (same store the normal player uses), so the result screen can offer
  "Làm lại câu sai" for exactly the items missed in the game.
- Item picking: prefer unseen and previously wrong items; when exhausted, cycle through wrong ones, then the rest.

## 2. Thử thách: three games (replace Sinh tồn, Tốc độ, Ghép cặp entirely)
Each run 3–6 minutes, portrait, one hand; all primary controls in the bottom 60% of the screen.

### Leo thang
- 12 steps, no timer. Higher steps prefer items the user got wrong before.
- Safe points after step 4 and step 8. Two one-time helps: "Bỏ hai" (remove two wrong options, mcq only) and "Đổi câu"
  (swap for another item of similar difficulty).
- Wrong answer ends the run with the score of the last safe point passed. Clearing step 12 wins.
- Points per step: 100, 200, 300, 500, 700, 1.000, 1.400, 1.800, 2.400, 3.000, 4.000, 5.000 (shown as a ladder on the side,
  current step highlighted, safe points marked).
- Kinds: mcq, tf, short, cloze, order. Needs ≥ 12 such items; with 10–11, 10 steps with safe points after 3 and 7.

### Ba chặng
1. Làm nóng — 45 s, answer as many as possible; each correct +10, streak bonus +5 per step of streak (cap +30).
2. Tăng tốc — 4 items, 15 s each; points = 20 + remaining seconds × 2.
3. Về đích — 3 items; before each, pick a stake 10 / 20 / 30; one "Cược đôi" per run (correct ×2, wrong −half the stake).
- No elimination. End rating: Đạt / Khá / Tốt by total score (thresholds set so a perfect run is ~Tốt, half right ~Đạt).
- Kinds: mcq, tf only (timed). Needs ≥ 12; with 10–11, Làm nóng is 30 s.

### Rút thẻ
- Exactly 10 turns, no timer. Each correct answer lets the player pick 1 of 3 face-down cards:
  +50 / +100 / +200 · ×1,5 current score · Khiên (blocks the next bad card) · Nhân đôi (next correct answer's card ×2) ·
  Thẻ xui (−15% current score). Odds: points 55%, ×1,5 10%, Khiên 12%, Nhân đôi 10%, Thẻ xui 13%.
- Wrong answer: explanation only, no draw. Never loses mid-run.
- Kinds: mcq, tf, short, cloze, order. Needs ≥ 10.

All three show the shared result screen with score, personal best (local), and "Làm lại câu sai".

## 3. Xếp khối (Block Blast core + light roguelite)
Own mode entry ("Xếp khối") next to Thử thách. Needs ≥ 6 items of kinds mcq, tf, short, cloze (the questions are rewards; the
board never waits for them). Local records only: best score, longest chain, today's daily result.

### 3.1 Core
- 8×8 grid. A tray of 3 pieces; a new tray only after all 3 are placed. No timer, no undo.
- Drag from the tray; the dragged piece floats 1.5 cells above the finger. Ghost outline (dashed) where it would land.
  When the drop would complete rows/columns, those lines pre-highlight with a light highlighter tint.
- Pieces: standard set (1, 2, 3, 4, 5 straight; 2×2, 3×3 squares; L/J 2×3 and 3×3; T; S/Z; corner 2×2). No rotation by default.
- **Smart dealer** (core of the fun): before dealing, search (all 6 orders × all positions, 8×8 is tiny) for a tray that can be
  fully placed; ~70% of trays include one piece that fits a tight gap or completes a line. Hard pieces (3×3, big L, 1×5) grow in
  share from stage 3. Never deal a tray with no legal first move unless the board is genuinely full (then game over flow).
- Seeded PRNG for everything random (mulberry32 or similar); "Lượt ngày" toggle seeds with the local date YYYY-MM-DD.
- Score: +10 per placed cell; each cleared line +80; N lines in one move add 80·N + 50·N².
- Chain multiplier: if at least one line clears within every 3 consecutive placements, the multiplier steps ×1 → ×1,5 → ×2 →
  ×2,5 … max ×5; three placements without a clear resets to ×1.

### 3.2 Stages
- 5 stage thresholds: 500 → 1.400 → 3.000 → 5.500 → 9.000. Reaching all 5 = "Hoàn thành", then "Chơi tiếp" (endless).

### 3.3 Questions as rewards (never block the board)
1. **Stage clear:** show 3 upgrade cards, pick 1 for free. Optional "Trả lời để nâng cấp": correct → all 3 cards go up one
   rarity, or reroll 3 new ones (player's choice). Skipping is one tap.
2. **Tools** under the grid: Xoay (rotate one tray piece 90°), Đổi (redeal the tray), Xóa ô (remove one filled cell).
   Max 3 tool uses per run total. Tap a tool → answer one question → correct activates it; wrong shows the explanation and
   the board is unchanged.
3. **Cứu bàn** (max 2 per run): when no piece fits, offer one question; correct clears the densest 3×3 area and keeps the chain.
   Declining or wrong → game over screen.

### 3.4 Upgrades (all unlocked from the start, max 5 active; names ≤ 2 words)
| Name | Effect | Rarity |
|---|---|---|
| Khối nhỏ | Pieces of 1–3 cells +25% | Thường |
| Thêm điểm | +5 per placed cell | Thường |
| Giữ chuỗi | Chain window 4 placements | Thường |
| Xóa mép | Clearing an edge row/column +60 | Thường |
| Bớt khó | Half as many 3×3 squares | Thường |
| Khối đơn | Every 2 trays, a bonus 1-cell piece | Thường |
| Xóa đôi | Clearing 2+ lines at once ×1,5 | Khá |
| Đổi tay | Free redeal at the start of each stage | Khá |
| Giữ chỗ | One hold slot for a piece | Khá |
| Lan ô | Row+column crossing clears 4 neighbours | Khá |
| Khởi chuỗi | A new chain starts at ×2 | Khá |
| Nạp nhanh | Correct answer gives 2 tool uses | Hiếm |
| Xóa sạch | Empty board +800, chain kept | Hiếm |
| Dọn hàng | Each stage clear wipes the fullest row | Hiếm |
| Cứu thêm | +1 Cứu bàn, clears 2 rows | Hiếm |
Effects are data-driven: one registry file, one entry per upgrade (id, name, text, rarity, hooks), so balancing is editing data.

## 4. Look, motion, sound (game screens are "Play" mode: the world's art, UI recedes)
Concept: highlighter-ink paper tiles on graph-paper desk. Calm screen, vivid moments.
- **Board:** graph-paper grid (fine lines from the theme ink at low alpha), works in Sáng and Đêm. Render board, pieces and
  particles on one `<canvas>` (DPR-aware, rAF only while something moves — no idle loop); UI (score, tools, cards) in DOM.
- **Tile palette:** 6 highlighter inks in OKLCH at matched lightness (yellow, pink, green, blue, orange, violet-blue), each tile
  flat with a 1–2 px lighter top edge and darker bottom edge (a printed paper tile, not a gradient blob). Dark theme: same hues,
  −15% chroma, slightly lighter. One piece = one ink.
- **Where colour gets loud** (only these moments): line clear sweep in the cleared tiles' ink; chain ×3+ tints the grid lines and
  the multiplier badge in the current ink; multi-clear (2+) flashes the cleared cross-section; stage clear; daily record.
- **Motion** (transform/opacity only on DOM; canvas tweens with the same curves):
  pick up: scale 1.05 + soft neutral shadow, 120 ms ease-out · drop: snap with tiny overshoot (spring bounce .15) · invalid
  drop: piece flies back to tray 220 ms ease-in-out · line clear: highlighter sweep left→right 140 ms, then tiles shrink and
  split into 2–4 flat flakes each that fall with gravity and fade (≤ 450 ms; these are the board's own tiles breaking, not
  confetti — no extra particles) · multi-clear: 40 ms hit-stop before the sweep, 3 px board shake (skip under reduced motion) ·
  score: odometer roll 250 ms, tabular nums · multiplier badge: punch scale 1 → 1.18 → 1 · stage clear: upgrade cards dealt with
  60 ms stagger and slight rotation, flip 180 ms (2D scaleX) · new tray: pieces slide in from below, 40 ms stagger.
- Reduced motion: no shake, no flakes (tiles just fade), sweeps become a quick tint.
- **Sound** (Web Audio synth, recipes in `src/lib/sound.ts`; load the sound-design skill): pick (soft paper lift), place (dry
  wood tick ~30 ms, slight random pitch ±3%), invalid (muted thud), clear (marker swish, pitch rises one step per chain level),
  multi-clear (swish + low body), tool/answer correct (pen tick), wrong (soft low pluck), stage clear (card riffle + two soft
  mallet notes), game over (single low mallet). Haptics: 10 ms on place, 20 ms on clear (existing haptics setting).
- Pace: game opens into play in < 3 s; every transition ≤ 250 ms and skippable by tap.
- The Thử thách games reuse the same motion vocabulary and sounds (ladder step rises with a sweep, card draws flip).
