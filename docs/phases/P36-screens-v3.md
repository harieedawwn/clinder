Status: TODO
Needs: P34
Touches: src/views/Home/**, src/views/Play/**, src/views/Result/**, src/views/Settings/**, src/views/Editor/**, src/views/Share/**, src/views/Guide/**
Model: Sonnet 5.5 · medium — applying a locked system to screens
Chain: no
Deploy: no · Screenshots: ≤6 (library, mode picker, question, result, settings, editor) at 360px as 1 contact sheet
Read: docs/spec/v3-look.md §2, §3; docs/DESIGN.md (v3); load skills art-direction, web-ui-multidevice

## Do
Redesign screens with the v3 system: library, mode picker (square tiles with mini previews, glass sheet, big option controls, "Tất cả phần" sheet), player (ink-spread answer, sheet-turn next question), result (odometer score, dealt wrong list), settings (grouped like gu anh/06), editor and share sheets. Wire the 6 signature transitions.
## Done when
- [ ] Every interaction animates (≤ 200 ms for frequent ones), reduced motion falls back to fades; no horizontal scroll at 360px; both themes.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
