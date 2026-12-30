Status: CLAIMED 2026-12-30 17:13 UTC
Needs: P35
Touches: src/core/dig/**, src/games/dig/**, public/sfx/** (only if a biome needs a cue)
Model: Sonnet 5.5 · high — many interacting rules (biomes, lối chơi, 24 relics, contracts, depth) where synergy bugs and balance edge cases matter; visuals reuse P34's palette/model system
Chain: no
Deploy: no · Screenshots: ≤8 (run-start picks, each of the 6 biomes mid-run) as 1 contact sheet
Read: docs/spec/blocks-v3.md §8 (all), §7 Mood; P34 + P35 Logs; load skills art-direction, sound-design

## Do
Implement spec §8: run-start screen (mỏ then lối chơi, 2 taps; Mỏ hôm nay), 6 biomes (terrain mix, twist, palette + 2–3 props each, inside the NIGHT mood), 8 lối chơi, 24 relics as registry entries with hooks into the engine, chests/ore veins/hollow rocks/springs/fossils placed by seeded noise, side contracts, Độ sâu 1–10 with records per depth, Sổ mỏ tabs (bombs, relics, biomes, fossils). First run of a new player: Đồi cỏ, no contract, simple.
## Done when
- [ ] One test per relic, per lối chơi, per biome twist; synergy tests for at least 6 risky pairs (e.g. Ngòi kép + Dây chuyền, Gương + Nhân bản, Tổ ong + Hẹn giờ).
- [ ] Soak (P32 bots) per biome × 3 lối chơi: careful bot loses < 3%, random bot > 25%; question rate per minute within ±20% of baseline for every combo; phá đảo still triggers by mastery only.
- [ ] Contact sheet: 6 biomes clearly different at a glance, all in the night mood; slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
