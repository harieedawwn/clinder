Status: DONE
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
- [x] Tests: each upgrade's effect (one test per entry), rarity raise/reroll, tool and revive limits, autosave round-trip.
- [x] A full run reaches stage 5 in a scripted test (seeded); answering wrong never changes the board.
- [x] 360px no horizontal scroll; slop_scan clean; `npm run verify` passes.

## Log
- Core: upgrades.ts (15-entry data registry → effects(run), offer() seeded from run seed+stage+nonce so the deal/daily board is untouched), tools.ts (3 uses/run, Cứu bàn 2/run, hold), pool.ts (mcq/tf/short/cloze, no note-bound). RunState gained up/tools/revives/redeals/trays/charge; old saves get defaults. 39 tests in src/core/blocks (one per upgrade, offers/rarity raise/reroll, limits, autosave round-trip, seeded bot run to stage 5 with revives).
- Decisions: Lan ô clears the 4 DIAGONAL neighbours (orthogonal ones are already on the cleared lines). Cứu thêm = +1 Cứu bàn and every rescue also clears the 2 fullest rows. Nạp nhanh = one right answer gives 2 charges (Xoay/Xóa ô twice; Đổi banks a free redeal). Giữ chỗ = tap a tray piece to stash it, tap the dashed slot to take it back. Khối đơn adds a 4th tray slot. Wrong answer costs nothing; wrong/declined Cứu bàn ends the run.
- "Choosing another set resets it" read as: each set has its own saved run (IndexedDB clinder.blocks.run:<setId>); Bỏ lượt / Lượt ngày toggle starts a new one. Finished runs are not resumed. Records per set: best, longest chain, daily score per date.
- UI: BlocksLab → BlocksRun (id optional; #/lab/blocks = no set, no questions), plus UpgradePick, ToolBar, AskPanel (QuestionCard + always-there Bỏ qua), EndCard (rescue offer / final with records). Mode "Xếp khối" (≥ 6 items) → #/blocks/<id>; StartPanel passes ModeInfo.blocks (one-line touch outside Touches).
- Checked (Playwright, 360px): no overflow, no console errors, upgrade pick → question → tool question → rescue offer → final, tap-hold, autosave resume, 0 idle frames. Sounds reuse P25 cues + pen.
