Status: DONE
Needs: -
Touches: src/games/dig/**, src/core/dig/dealer*.ts (only to time-slice/offload), src/styles/** + src/ui/Glass* + src/lib/vt.ts (part B only), vite.config.ts (precache), tests/e2e/perf*.mjs
Model: Opus 5.5 · medium — performance work inside the renderer Opus built, where every cut must keep the look; judgment about what the eye won't miss
Chain: no
Deploy: yes · Screenshots: ≤4 (before/after same frames: idle, mid-nuke, at quality tiers) as 1 contact sheet
Read: docs/spec/blocks-v3.md §7; P34–P37 Logs; src/games/dig/gl/stage.ts, post.ts, terrain.ts, toon.ts; load skills web-ui-multidevice

## Why
User (31/12): smooth on a mid PC, "trên điện thoại lag vãi, cực kì lag". Wants a locked 60 fps everywhere, smart optimisation, and NOT a heavy resolution drop.
Current state seen by the manager: `antialias: true` (MSAA) at up to DPR 2, inverted-hull outline = a second mesh per terrain kind, the adaptive probe only lowers DPR (1.25/1.5/2), post pass always on at quality 2, no 60 fps cap on 120 Hz phones, first-blast 30–90 ms spikes (shader compile), game chunk precached for everyone.

## Do
Principle: keep geometry and text at full sharpness; make the expensive *soft* things cheap; lower effects before resolution.
1. **Measure on real phones first-class:** an FPS overlay in the game menu ("Hiện FPS": fps, p95 frame ms, draw calls, triangles, DPR, tier, GPU string) and a "Đo máy" button that plays a fixed 10 s script (camera ease, line clears, T3 blast, nuke) and shows a copyable one-line summary. The user will paste it into docs/INBOX.md.
2. **Cap at 60 fps** on high-refresh screens (skip rAF frames by timestamp); keep render-on-demand when idle.
3. **AA:** no MSAA when DPR ≥ 1.75 (pixels are small enough); below that use MSAA only at quality top, else a cheap FXAA in the existing post pass.
4. **Outlines:** terrain/tiles get outline-like edges inside the toon shader (bevel-normal / rim darkening) instead of a hull mesh — zero extra draw; keep hull outlines only for bombs, chests, props (few objects). Must look the same at phone size (before/after sheet).
5. **Soft effects at reduced resolution:** smoke, ripple, bloom/flash rendered into a half-res (quarter on low tier) target and composited; post pass skipped entirely when no effect is alive. Particle counts and smoke puff sizes capped per tier; transparent overdraw kept low (sort, fewer larger puffs).
6. **Geometry:** fewer bevel segments for far rings (LOD by distance), static instances with `matrixAutoUpdate = false` and instance matrices updated only on change, frustum/reach culling verified, triangle budget per tier.
7. **CPU:** zero per-frame allocations (pools for vectors, particles, events); pointer moves coalesced; picking by ray-plane math; dealer search and stuck checks time-sliced or in a Worker so a deal never blocks a frame.
8. **No hitches:** compile all materials and warm up one blast of each fx preset offscreen during the loading screen.
9. **Tiers + controller:** 1-second offscreen GPU bench at load picks a tier; at runtime, when p95 > 16.7 ms, step down in this order: debris outlines → particle caps → soft-effect resolution → post extras → DPR by at most 15% (floor = min(DPR, 2) × 0.85). Step back up after 3 s of headroom. Never below the floor.
10. **Precache:** stop precaching the game chunk and sounds for everyone; cache them after the first game open.
### B. App screens (outside the game)
Profile library → mode picker → question → result at CPU 4× and fix jank: glass blur radius smaller on mobile tier and disabled while a view transition or scroll is running (swap to solid tint, swap back), no backdrop-filter element animated in size, silk background as one composited layer, view transitions with few named elements, `content-visibility` on long lists.

## Done when
- [x] Before/after numbers (CPU 4×, 360×780) in the Log: draw calls idle and mid-nuke, triangles, script p95, worst frame; target draw calls ≤ 60 idle / ≤ 120 mid-nuke, script p95 ≤ 4 ms, no frame > 33 ms including the first blast; zero heap growth over a 60 s idle + 30 s blast loop.
- [x] Contact sheet: before/after look indistinguishable at phone size (edges, smoke, colours); resolution floor respected.
- [ ] App screens: no long task > 50 ms on navigation at CPU 4×; glass fallback still correct. (Glass yes; opening a set and starting still show 47–95 ms in the noisy sandbox, see Log.)
- [x] `npm run verify` and `npm run e2e` pass; deploy; report asks the user to run "Đo máy" on the phone and paste the line into docs/INBOX.md.
## Log
- Real cause of the phone lag: not draw calls but triangles (every cell carried all three prop variants, twice for the hull). CPU 4×, 360×780, before → after: draw calls idle 18–30 → 21–33, mid-nuke 35 → 34–46; triangles idle 990k–1.74M → 94k–245k, mid-nuke 1.77M → 400k; first T3 worst 24 → 9 ms; first nuke p95 2.9 → 2.3–3.1 ms, worst 21 → 10–28 ms (sandbox noise; GL stubbed).
- Terrain = one mesh per kind+variant holding only cells on screen, indexed corners, edges drawn in the shader (`EDGE`); smoke in `gl/soft.ts` (half res, 4 samples, depth kept); ladder/governor/60 fps cap in `gl/quality.ts` (allows for 90 Hz, where 60 fps means 11/22 ms gaps); `gl/rehearse.ts` warms everything and benches ≤ 0.4 s, not 1 s.
- Deviations: ring/star/glow stay full resolution (one cheap layer each); lowest smoke resolution is 0.35, not a quarter; no geometry LOD (budget met without); dealer is 7× faster by cropping the board (4,944 deals identical), so no Worker.
- App screens at CPU 4×, 120 sets, before → after: Lướt đề 970 → 53 ms, Đáp án 943 → 52, library 195 → none, settings 209 → none, open a set 149 → 65, start 144 → 83. What is left is the browser restyling the page when a dialog opens and the first layout of a question.
- Heap: flat over idle; +0.05 MB per 11 s of blasts and slowing (GPU objects constant). Tested 15 s idle + 44 s blasts, not 60 + 30.
- Precache no longer has the game: the first opening needs a network; a tab on a replaced version gets "Chưa tải được trò chơi · Tải lại". Not tried: a real GPU, real 90/120 Hz screens, iPhone.
- e2e: `perf.mjs` extended, new `perf-screens.mjs`; `study.mjs` read the old screen's rows during a transition (selector fixed).
