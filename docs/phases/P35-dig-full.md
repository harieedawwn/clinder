Status: CLAIMED 2026-12-30T16:52Z
Needs: P34, P33
Touches: src/games/dig/**, src/core/dig/** (data only), src/modes/registry.ts, src/state/router.svelte.ts, src/games/blocks/** (delete), src/core/blocks/** (delete)
Model: Sonnet 5.5 · medium — fill in by data on the systems P32/P34 built
Chain: no
Deploy: no · Screenshots: ≤6 as 1 contact sheet
Read: docs/spec/blocks-v3.md (all); P32 + P34 Logs; user feedback on #/lab/dig in docs/INBOX.md

## Do
The user liked P34 (look, effects, sound). First: world 40×40 with the camera easing out as the pit grows (spec §1); desktop layout for the game (docs/DESIGN.md "Screen": full-window stage, docked HUD, mouse/wheel/keyboard). Then: models + fx presets for the remaining 20 bombs (by tier rules), level-3 variants; Xưởng; inventory UI; Sổ mỏ (bombs tab now; P36 adds relics/biomes/fossils) with turntable; phá đảo flow + stats + buttons; game settings (question order); records; replace the old Xếp khối (mode entry, route `#/blocks/<id>`, delete src/games/blocks + src/core/blocks); autosave/resume.
## Done when
- [ ] 40×40 world keeps 60 fps targets from P34 (instancing, nothing renders while idle); desktop 1440×900 and phone 360×780 both laid out properly.
- [ ] Every bomb usable in a debug "all bombs" lab toggle; each has a distinct preview, model and blast.
- [ ] Full seeded run to phá đảo in an e2e script; resume after reload; initial JS unchanged.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
