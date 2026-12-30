Status: CLAIMED 2026-12-30 16:03 UTC
Needs: P32
Touches: src/games/dig/** (new), src/lib/sound.ts, src/lib/sfx/** (new), public/sfx/** (new), assets-src/sfx/**, package.json (three), src/state/router.svelte.ts, src/App.svelte (lab route only)
Model: Opus 5.5 · medium — 3D look, cel shading and explosion feel are pure taste
Chain: no
Deploy: yes (hidden route #/lab/dig, playable without a set) · Screenshots: ≤8 frames (idle world, drag piece, line clear, bomb preview, T1 blast mid, T5 nuke mid, crater orbit, dark theme) as 1 contact sheet
Read: docs/spec/blocks-v3.md §1, §2, §7; P32 Log; load skills art-direction, sound-design, web-ui-multidevice, asset-sourcing

## Do
Renderer and feel on top of the P32 engine: three.js lazy chunk; cel-shaded terrain with layered strata, pit, pieces, drag
on touch/mouse with ghost + line pre-highlight; energy bar + question burst using src/games/shared/QuestionCard; bomb drag with
blast preview; full explosion pipeline (spec §7) with a tier-scaled fx preset system; implement models + fx for 4 reference
bombs (Bom tròn T1, Bom khoan T2, Hố đen T4, Hạt nhân T5) so P35 can fill the rest by data; crater orbit camera.
Sound: slice the user's recording into variants (script in scripts/sfx-slice.mjs or .py, outputs in public/sfx/, lazy-loaded),
pitch variation, layered recorded variants for big tiers (no synthesized explosions); synthesized UI cues for place/clear/charge.
## Done when
- [ ] 60 fps on a 4× CPU-throttled Chrome at 360×780 during a T3-size blast; nothing renders while idle.
- [ ] Contact sheet reviewed against spec §7 (no flat default boxes, outlines + 3-band toon, coloured shadows).
- [ ] Report gives the link https://harieedawwn.github.io/clinder/#/lab/dig and asks the user to try it on a phone (feel, sound) before P35.
## Log
