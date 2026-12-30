Status: TODO
Needs: P35, P34
Touches: src/games/dig/**, src/core/dig/** (data only), src/modes/registry.ts, src/state/router.svelte.ts, src/games/blocks/** (delete), src/core/blocks/** (delete)
Model: Sonnet 5.5 · medium — fill in by data on the systems P33/P35 built
Chain: no
Deploy: no · Screenshots: ≤6 as 1 contact sheet
Read: docs/spec/blocks-v3.md (all); P33 + P35 Logs; user feedback on #/lab/dig in docs/INBOX.md

## Do
Apply the user's P35 feedback first. Then: models + fx presets for the remaining 20 bombs (by tier rules), level-3 variants; Xưởng; inventory UI; Sổ bom with turntable; phá đảo flow + stats + buttons; game settings (question order); records; replace the old Xếp khối (mode entry, route `#/blocks/<id>`, delete src/games/blocks + src/core/blocks); autosave/resume.
## Done when
- [ ] Every bomb usable in a debug "all bombs" lab toggle; each has a distinct preview, model and blast.
- [ ] Full seeded run to phá đảo in an e2e script; resume after reload; initial JS unchanged.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
