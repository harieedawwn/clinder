Status: CLAIMED 2026-12-18T02:50:20Z
Needs: -
Touches: src/games/blocks/** (new), src/core/blocks/** (new, pure logic + tests), src/lib/sound.ts, src/state/router.svelte.ts, src/App.svelte (route only)
Model: Opus 5.5 · medium — game feel, drag on touch and the look of the board can't be fully specified; this is where taste decides quality
Chain: no
Deploy: yes (hidden route only, so the user can feel it on a real phone) · Screenshots: ≤6 frames (idle, dragging with pre-highlight, clear sweep mid-frame, flakes, multi-clear, Đêm theme) as 1 contact sheet
Read: docs/spec/games.md §3.1, §3.2, §4; load skills art-direction, sound-design, web-ui-multidevice

## Do
- Pure logic in `src/core/blocks/`: seeded PRNG, piece set, board ops, line detection, scoring + chain, smart dealer (spec §3.1), stage thresholds. Tests.
- Canvas board + DOM HUD in `src/games/blocks/`: drag with finger offset, ghost, pre-highlight, all motion in spec §4, reduced-motion variants, no idle rAF.
- Sound cues for the game in `src/lib/sound.ts` (recipes, ≤ 200 ms except stage clear), haptics via the existing helper.
- Hidden route `#/lab/blocks` that plays with no set (questions come in P26); not linked from the UI.
- Lazy chunk; initial JS unchanged.
- Leave hooks for P26: upgrade effects (dealer weights, scoring hooks, hold slot), tool actions (rotate piece, redeal, remove cell), revive (clear densest 3×3), run state serialisable to JSON.

## Done when
- [ ] Tests: line clears incl. row+column cross, 80·N+50·N² scoring, chain steps/reset, dealer never deals an unplaceable tray on a board where a placeable one exists (property test over 500 random boards), same seed → same pieces.
- [ ] 60 fps drag on a throttled (4× CPU) Chrome profile; no rAF running while idle (check with a counter).
- [ ] Works in Sáng and Đêm, 360px portrait and a 16:9 landscape window; touch and mouse.
- [ ] Contact sheet reviewed against spec §4 (flat tiles, colour only in the listed moments, nothing from the DESIGN do-not list); slop_scan clean; `npm run verify` passes.
- [ ] Report gives the user the link https://harieedawwn.github.io/clinder/#/lab/blocks and asks them to try it on their phone before P26.

## Log
