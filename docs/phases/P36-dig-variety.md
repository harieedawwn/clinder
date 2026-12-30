Status: DONE
Needs: P35
Touches: src/core/dig/**, src/games/dig/**, public/sfx/** (only if a biome needs a cue)
Model: Sonnet 5.5 · high — many interacting rules (biomes, lối chơi, 24 relics, contracts, depth) where synergy bugs and balance edge cases matter; visuals reuse P34's palette/model system
Chain: no
Deploy: no · Screenshots: ≤8 (run-start picks, each of the 6 biomes mid-run) as 1 contact sheet
Read: docs/spec/blocks-v3.md §8 (all), §7 Mood; P34 + P35 Logs; load skills art-direction, sound-design

## Do
Implement spec §8: run-start screen (mỏ then lối chơi, 2 taps; Mỏ hôm nay), 6 biomes (terrain mix, twist, palette + 2–3 props each, inside the NIGHT mood), 8 lối chơi, 24 relics as registry entries with hooks into the engine, chests/ore veins/hollow rocks/springs/fossils placed by seeded noise, side contracts, Độ sâu 1–10 with records per depth, Sổ mỏ tabs (bombs, relics, biomes, fossils). First run of a new player: Đồi cỏ, no contract, simple.
## Done when
- [x] One test per relic, per lối chơi, per biome twist; synergy tests for at least 6 risky pairs (e.g. Ngòi kép + Dây chuyền, Gương + Nhân bản, Tổ ong + Hẹn giờ).
- [x] Soak (P32 bots) per biome × 3 lối chơi: careful bot loses < 3%, random bot > 25%; question rate per minute within ±20% of baseline for every combo; phá đảo still triggers by mastery only.
- [x] Contact sheet: 6 biomes clearly different at a glance, all in the night mood; slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
- 2026-12-30: spec §8 in. Engine: `biomes/gen/perks/styles/depth/relics/contracts/loot/strike/twists/setup`; a perk is data (`perks.ts`), relics and lối chơi only declare it. Save v2, v1 migrates.
- Balance (±20% questions/placement): mine energy cap Sa mạc 1.12, Núi lửa 1.08, Mỏ cổ 1.1, Kiến trúc sư 1.1; Pháo thủ 0.8 (bigger bombs grow the pit, which already slows the bar).
- Readings of the spec: rescues are now limited (3, Kẻ liều 1, min 1); Kẻ liều "x2" = coins; Tổ ong = three bombs touching each other; Lõi lạnh = ice conducts chains.
- Outside Touches: cues chest/relic/sand/splash/fossil in `src/lib/sfx/dig.ts` (no new blasts), checks in `tests/e2e/dig.mjs`.
- UI: `Start`, `ContractPick`, `Chips`, `Notice`, Sổ mỏ tabs; first run ever skips the start screen; lab gets "Đổi mỏ và lối chơi". `__dig.start(setup, seed)` for shots.
- Verified: 440 unit tests (soak per mine x 3 lối chơi), e2e 67 checks, slop_scan clean, 360px no overflow. Not tried: real phone, sound by ear.
