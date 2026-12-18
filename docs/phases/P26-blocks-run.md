Status: CLAIMED 04:58Z 2026-12-18
Needs: P24, P25
Touches: src/games/blocks/**, src/core/blocks/**, src/modes/registry.ts, src/state/router.svelte.ts
Model: Sonnet 5.5 · medium — rules and data are specified; core feel already built in P25
Chain: no
Deploy: no · Screenshots: ≤4 (upgrade pick, tool question, revive offer, game over/records) as 1 contact sheet
Read: docs/spec/games.md §3.3, §3.4, §4; P25 Log; load skills art-direction, sound-design

## Do
- Upgrade registry (data-driven, spec §3.4) + stage-clear pick (with optional answer to raise rarity / reroll), max 5 active.
- Tools (Xoay, Đổi, Xóa ô; 3 uses/run) and Cứu bàn (2/run) via the shared question card from P24.
- Mode entry "Xếp khối" in the registry (needs ≥ 6 mcq/tf/short/cloze items), route `#/blocks/<setId>`; keep `#/lab/blocks`.
- Autosave the run (IndexedDB, per set) on every placement; resume on return; "Bỏ lượt" and choosing another set reset it.
- Local records: best score, longest chain, Lượt ngày result per date. Game over screen with records and "Chơi lại".
- Apply user feedback on P25 from docs/INBOX.md first, if any.

## Done when
- [ ] Tests: each upgrade's effect (one test per entry), rarity raise/reroll, tool and revive limits, autosave round-trip.
- [ ] A full run reaches stage 5 in a scripted test (seeded); answering wrong never changes the board.
- [ ] 360px no horizontal scroll; slop_scan clean; `npm run verify` passes.

## Log
