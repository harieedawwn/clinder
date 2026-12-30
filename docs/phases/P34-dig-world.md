Status: DONE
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
- [~] (script time only, real GPU not measured: see Log) 60 fps on a 4× CPU-throttled Chrome at 360×780 during a T3-size blast; nothing renders while idle.
- [x] Contact sheet reviewed against spec §7 (no flat default boxes, outlines + 3-band toon, coloured shadows).
- [x] Report gives the link https://harieedawwn.github.io/clinder/#/lab/dig and asks the user to try it on a phone (feel, sound) before P35.
## Log
- `src/games/dig/`: `gl/` (stage + clock, terrain, tiles, bomb models, camera), `fx/` (presets, motions, smoke, debris, flat shapes), `game.ts` (events → show, fingers → engine), `lab.ts` (playground: sample set, 4 bombs in hand, ⋮ menu). Lazy chunk 182 KB gzip; initial JS 72.1 KB.
- P35 adds a bomb = entry in `MODELS` (gl/bombModels.ts) + override in `OWN` (fx/presets.ts); a new choreography = function in `MOTIONS`. The other 20 already work with their tier's plain casing and fx.
- Choices: own toon ShaderMaterial instead of MeshToonMaterial (cheaper, strata + exact cast shadows from a height texture); MP3 instead of Ogg Opus (Safari before 18.4 cannot decode it); the camera dips for the nuke so the mushroom reads.
- Measured at 360×780, CPU 4×, GL draws stubbed: T3–T5 blasts p95 ≤ 3 ms script per frame, one 25 ms frame on the very first blast (inside its hit-stop); 0 frames while idle. The sandbox only has a software GPU, so 60 fps must be judged on a phone.
- Added `tests/e2e/dig.mjs` (outside Touches; real drags, all 24 bombs in step with the engine). Tests step the clock with `__dig.game.stage.advance(ms)`.
- Open: sounds never heard by ear; the PWA precaches the 674 KB game chunk for everyone (vite.config.ts, decide in P35/P36); mp3 files are not precached, so blasts are silent offline until heard once.
- After the user saw the first build: night backdrop, stage light on the pit, deeper palette, rounder blocks, new details and tiles; landscape layout removed. See spec §7 "Mood" and docs/DESIGN.md "Screen".
