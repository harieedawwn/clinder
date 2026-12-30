Status: CLAIMED 2026-12-30 15:38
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
- [ ] Tests per rule incl. irregular-pit lines, every bomb's blast shape (snapshot of affected cells), chain detonation order, coin economy, save round-trip and corrupt-save rejection.
- [ ] Soak: 200 seeded bot runs. A "careful" bot (answers 80% right, places sensibly) loses < 2%; a "random" bot (25% right, random placements) loses > 30%; dealer never shows a repeat streak > 3 of the same piece.
- [ ] Learning: items answered wrong appear ≥ 2× as often as mastered ones; phá đảo triggers at the spec threshold.
## Log
