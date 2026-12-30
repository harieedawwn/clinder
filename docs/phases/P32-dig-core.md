Status: DONE
Needs: -
Touches: src/core/dig/** (new, pure TS + tests)
Model: Sonnet 5.5 · high — game rules, a fair-but-random dealer and a learning engine; correctness and edge cases matter more than taste
Chain: no
Deploy: no · Screenshots: none
Read: docs/spec/blocks-v3.md (all)

## Do
Pure, serialisable game engine for Xếp khối v3 (no rendering): seeded RNG; world + terrain rings with seeded noise and layers;
pit; pieces + shuffle-bag + size growth with area; line detection on irregular pits; energy bar with 4 charges; question burst
→ offer tiers; bomb registry (all 24 types: shape function, damage, specials, synergy hooks, level 1–3 params); arming,
chain detonation, terrain damage, coin drops; inventory, Xưởng economy; stuck detection + rescue; fair dealer (spec §3);
learning engine (spec §4) with item picker; mastery + phá đảo; run save/load with validation; records + Sổ bom data.
Expose an event stream (placed, cleared, charged, exploded{cells, layersPeeled, coins}, …) so the renderer can animate.
## Done when
- [x] Tests per rule incl. irregular-pit lines, every bomb's blast shape (snapshot of affected cells), chain detonation order, coin economy, save round-trip and corrupt-save rejection.
- [x] Soak: 200 seeded bot runs. A "careful" bot (answers 80% right, places sensibly) loses < 2%; a "random" bot (25% right, random placements) loses > 30%; dealer never shows a repeat streak > 3 of the same piece.
- [x] Learning: items answered wrong appear ≥ 2× as often as mastered ones; phá đảo triggers at the spec threshold.
## Log
- Done in `src/core/dig/`. API: `newRun(poolIds(set), seed)`, `place/arm/explode` (run.ts), `startBurst/answer` (quiz.ts), `choose/skipOffer/reroll/buy` (shop.ts); each returns events, or null if not allowed. `previewPlace/previewBomb`, `serialize/deserialize(text, ids)`, `updateRecords`.
- UI must: feed `answered` events into the set's progress, add `run.playMs` before `updateRecords`, pass the drag `dir` for `aimed()` bombs, set `run.learn.order` from the game settings.
- Choices beyond the spec: an armed bomb counts as filled for lines and may sit on a block; Kích nổ also fires timers (×1; ×2 only when the timer runs out); "bigger energy charges" = Sạc khỏe (+20% energy per level); Nhân bản is offered only after a bomb was used.
- Tuned after soak: charge = 3+√area and tier bonus at area 60/150 (the spec numbers made the pit huge, questions rare, phá đảo only 27%).
- Soak (200+200, 600 actions): careful loses 0, 93% reach phá đảo (~390 actions, ~70 questions); random (25% right) loses 200/200, far above the 30% floor: check by hand in P35.
- Open for P35 playtest: a long run digs ~500 of 576 cells, so the world may need to grow (`WORLD` in config.ts). Soak adds ~30 s to verify; bomb data changes need `vitest -u`.
