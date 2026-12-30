Status: DONE
Needs: P34, P33
Touches: src/games/dig/**, src/core/dig/** (data only), src/modes/registry.ts, src/state/router.svelte.ts, src/games/blocks/** (delete), src/core/blocks/** (delete)
Model: Sonnet 5.5 · medium — fill in by data on the systems P32/P34 built
Chain: no
Deploy: no · Screenshots: ≤6 as 1 contact sheet
Read: docs/spec/blocks-v3.md (all); P32 + P34 Logs; user feedback on #/lab/dig in docs/INBOX.md

## Do
The user liked P34 (look, effects, sound). First: world 40×40 with the camera easing out as the pit grows (spec §1); desktop layout for the game (docs/DESIGN.md "Screen": full-window stage, docked HUD, mouse/wheel/keyboard). Then: models + fx presets for the remaining 20 bombs (by tier rules), level-3 variants; Xưởng; inventory UI; Sổ mỏ (bombs tab now; P36 adds relics/biomes/fossils) with turntable; phá đảo flow + stats + buttons; game settings (question order); records; replace the old Xếp khối (mode entry, route `#/blocks/<id>`, delete src/games/blocks + src/core/blocks); autosave/resume.
## Done when
- [x] 40×40 world keeps 60 fps targets from P34 (instancing, nothing renders while idle); desktop 1440×900 and phone 360×780 both laid out properly.
- [x] Every bomb usable in a debug "all bombs" lab toggle; each has a distinct preview, model and blast.
- [x] Full seeded run to phá đảo in an e2e script; resume after reload; initial JS unchanged.
- [x] slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
- World 40×40 (rings widened; terrain draws only instances within the camera's reach). Rules tests stay on a 24×24 board (testkit).
- 20 casings in gl/casings.ts, 8 choreographies in fx/shows.ts (lines, strikes, roll, hop, fly, beam, quake, arcs). Lab menu "Thử mọi quả bom".
- `#/blocks/<id>` is now DigRun (store.ts: run per set, records, question order). Xưởng, Sổ mỏ (turntable), phá đảo/over panels, keys (Space, Q, X, B, arrows, Esc), 340px rail ≥ 900px.
- Old blocks code, blocks e2e and blk-* sounds removed; e2e now runs dig.mjs (seeded bot run to phá đảo + resume). Old runs/records of the old game are not migrated.
- CPU 4×, 360×780, GL draws stubbed: blast script p95 ≤ 2.4 ms, worst frame 23 ms. Not checked: real GPU/phone fps with the larger world, sounds by ear.
- Open (P36/P37): PWA still precaches the game chunk (~720 KB raw); DigRun.svelte is ~360 lines.
