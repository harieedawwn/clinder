Status: DONE
Needs: -
Touches: src/views/Challenge/**, src/games/shared/** (new), src/modes/registry.ts, src/core/challenge*.ts (new, pure logic + tests)
Model: Sonnet 5.5 · medium — rules are fully specified; logic is pure and unit-testable, UI reuses existing components
Chain: no
Deploy: no · Screenshots: ≤4 (ladder, Ba chặng timer, card draw, result) at 360px, viewed as 1 contact sheet
Read: docs/spec/games.md §0, §1, §2, §4 (motion/sound vocabulary); load skills art-direction, web-ui-multidevice

## Do
- Build the shared question card (`src/games/shared/`): item picker (unseen/wrong first), hint halving, answer feedback,
  explain panel that pauses timers, progress update. Reuse `src/play/*` kind components for the answer UI; P26 will reuse this card.
- Replace Sinh tồn / Tốc độ / Ghép cặp with Leo thang, Ba chặng, Rút thẻ (rules in spec §2). Pure scoring/picking/odds logic in
  `src/core/` with tests; components only render. Delete the old game files.
- Registry: hint text "Leo thang, ba chặng, rút thẻ"; availability by the new minimums.
- Use only existing sound cues and haptics (do not edit src/lib/sound.ts — P25 owns it). Motion per spec §4.
- Lazy-load the games (dynamic import); initial JS stays ≤ 90 KB gzip.

## Done when
- [x] Unit tests: ladder points + safe-point fallback (12 and 10 steps), Ba chặng scoring incl. Cược đôi, Rút thẻ odds sum to 100% and Khiên/Nhân đôi/Thẻ xui interactions, hint halving, picker order.
- [x] Each game runs start→finish with a sample set; timers pause during the explanation; "Làm lại câu sai" lists exactly the missed items.
- [x] Sets below the minimum don't offer the game; 10–11 item sets use the reduced variants.
- [x] 360px: no horizontal scroll, controls in the bottom 60%; reduced motion respected; slop_scan clean on touched files; `npm run verify` passes.

## Log
- Core: `src/core/challenge.ts` (picker, hint halving, Bỏ hai, counts), `challengeLadder/Stages/Cards.ts` + tests. Shared card + clock + result in `src/games/shared/`; games in `src/views/Challenge/{Ladder,Stages,Draw}.svelte`, lazy via dynamic import. Old Sinh tồn/Tốc độ/Ghép cặp deleted; `Best` is now ladder/stages/cards.
- Decisions: timed stages draw single-answer mcq + tf; tf auto-checks when every statement is marked. A game counts only full-score answers as right. Wrong in Về đích without Cược đôi = 0 (spec silent); with Cược đôi = −half stake. Ba chặng thresholds: Tốt ≥ 450, Khá ≥ 250. 10-step ladder points (spec silent): 100…5000 (see challengeLadder.ts). Nhân đôi doubles only good cards and is spent by the next card.
- Warm-up: the card open when time ends is dropped uncounted. Items with a noteId are never drawn. "Dừng" keeps the answers already recorded.
- Checked in Chromium at 360px: Leo thang, Ba chặng, Rút thẻ run start→finish, no horizontal scroll, no console errors; "Làm lại câu sai" count matches misses. Not seen: the card-flip frame (no screenshot), slop_scan leaves 3 filler-copy false positives on plain button labels (Dừng, Thư viện, Gợi ý).
- Svelte `state_referenced_locally` warnings in the three games are intentional (props read once; each run is remounted).
