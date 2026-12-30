# Xếp khối v3 — dig, bomb, learn

One game, named **Xếp khối** (replaces the current Xếp khối entirely). Decided with the user 2026-12-30.
Goals: relaxing yet addictive, high replay value, real learning, gorgeous cel-shaded 3D, very satisfying explosions.

## 1. World
- A 3D block of terrain, 40×40 cells (user: "khu xung quanh to hơn nữa"; tune), the camera eases out as the pit grows, seen from a tilted top-down camera. In its centre a 2×2 **pit**: the board.
- Terrain cells around the pit get harder with distance (rings, with seeded noise so it looks natural):
  đất (1 layer) → sỏi (2) → đá (3) → quặng (3, drops coins) → băng (2, blast spreads 1 cell) → kim loại (5) → lõi pha lê (8).
  Each hit peels one layer; the inner layer's colour shows (visible strata).
- Destroyed terrain becomes pit floor (playable cells).

## 2. Core loop
1. Place pieces from a tray of 3 into the pit. Early pieces are 1 and 2 cells; the share of bigger pieces (3–5 cells, L, T,
   squares) grows with pit area.
2. A **line** = a maximal contiguous horizontal or vertical run of pit cells, length ≥ 2, all filled → clears (Block Blast feel).
   Energy gained = run length (× chain/combo multipliers).
3. **Energy bar** with up to 4 charges. Capacity per charge starts tiny (2–3 lines) and grows with pit area.
4. Tap the bar (or it prompts when full) → a **question burst**: answer as many questions as there are charges, one after another.
   Each wrong answer only consumes its charge; nothing else happens. Number of correct answers in the burst (c) + pit size
   decide the tier of the bomb offers: tier ≈ min(5, c + areaBonus).
5. Correct → **pick 1 of 3 bombs** (this is how players choose a playstyle). Bombs go to an inventory (3 slots, upgradable).
6. Drag a bomb into the pit (only on pit cells). While dragging, the blast area previews on the world. Dropping **arms** it.
   Armed bombs explode when the player taps "Kích nổ", or when a line clear passes through them (chain synergy).
   Several armed bombs detonate in sequence → chain combo multiplier on coins and energy.
7. Blasts damage terrain (expanding the pit in the direction the player chose) and clear placed blocks.
8. **Coins** from ore, crystal, lines, chains, correct streaks. Spend in **Xưởng** (opens any time, pauses): upgrade bomb types
   (3 levels each; level 3 changes model and effect), +1 inventory slot, reroll tokens for bomb offers, bigger energy charges.
9. Bigger pit → stronger offers, but farther terrain is harder: there is always something worth upgrading.

## 3. Losing is possible, but only by careless play (user requirement)
- Lose = no legal placement, no bomb in inventory, and the rescue fails.
- **Rescue** when stuck: up to 3 questions; one correct gives a free tier-1 rescue bomb. A random clicker on 4-option MCQ fails
  all 3 ~42% of the time; a learner almost never does.
- The **dealer** keeps a winning path open but must look random: seeded RNG, shuffle-bag per piece family (no streaks of the
  same piece), always deals a tray whose pieces can all be placed in some order if any such tray exists, quietly raises the
  share of small pieces when the pit is dense or the player is struggling (rubber-band), occasionally deals a tighter but
  solvable tray ("tricky"). Never visible as a pattern; no "help" labels.

## 4. Learning engine (inside a run)
- Item pool: mcq, tf, short, cloze, order (no note-bound items). Needs ≥ 6.
- Per item a box 0–3 (in-run Leitner). Wrong → box 0, comes back after 2–4 other items. Right → box +1, longer gap.
  Items wrong often recur more; mastered items rarely appear.
- Order setting in the game's own settings: Thông minh (default) / Theo thứ tự / Ngẫu nhiên.
- Hint (`!!`) usable; a hinted correct answer counts as right but doesn't raise the box.
- Every answer updates the set's normal progress (wrong list for "Làm lại câu sai").
- **Mastered** = right twice with ≥ 3 other items between and last answer right. **Phá đảo** when ≥ 90% of items are mastered
  (100% for sets under 10 items).

## 5. Win, review, endless
- Phá đảo: camera pulls back and slowly orbits the whole dug crater; stats: câu đã thuộc, bom đã dùng, ô đất đã phá, chuỗi dài
  nhất. Buttons: Chơi tiếp (endless, same world), Làm bài (opens the test mode of this set), Thư viện.
- Runs autosave per set (resume after the tab is killed). "Bỏ lượt" starts fresh.
- Persistent across runs: **Sổ bom** (collection of bombs discovered, with a turntable preview and best blast), best score,
  biggest pit, fastest phá đảo. No permanent stat upgrades.

## 6. Bombs: 24 types, 5 tiers, 3 levels each
Weapon-design rules: each type has an instantly readable blast shape; the preview always shows the exact area; higher tier →
bigger, more ornate casing, glowing core, trail, longer and richer explosion, clear tier colour
(steel → green → blue → violet → gold/nuclear); synergies between types; level 3 of a type changes model and effect.
Numbers are starting values for playtest tuning; all bombs live in one data registry (id, tier, shape fn, damage, special hook,
model params, fx params).
- T1: Pháo nhỏ (small plus) · Bom tròn (3×3) · Thuốc nổ dây (whole row run) · Mìn cột (whole column run)
- T2: Chữ thập (row + column) · Bom chéo (X) · Bom khoan (drills straight through hard layers, depth 4) · Bom chùm (splits into
  4 mini bombs nearby) · Bom hẹn giờ (explodes after 3 placements, ×2 damage)
- T3: Dây chuyền (detonates adjacent bombs and ore) · Bom từ (pulls coins, ore ×2) · Bom nhiệt (×3 on metal and ice) ·
  Bom sóng (hollow ring r=2–3) · Bom lăn (rolls in the dragged direction until hard terrain, then 3×3) · Bom nảy (bounces 3 times)
- T4: Tên lửa (flies to the farthest terrain in a direction, big blast) · Hố đen (pulls in, then clears 5×5) · Pha lê (turns
  blasted terrain into coin crystals) · Mưa bom (8 strikes over the pit edge) · Tia (3-wide beam across the map) · Địa chấn
  (1 damage to every terrain cell bordering the pit) · Nhân bản (repeats the last bomb used)
- T5: Hạt nhân (radius 5, ×5 terrain damage, white flash, cel mushroom cloud, long echo) · Phản vật chất (erases 7×7 including core)

## 7. Look and feel
- **Mood (user feedback on P34: "sáng quá… chả có gì thú vị", wants blocks "xinh, hoàn hảo, satisfy"):** the game is its own night in every app theme (`NIGHT` in gl/palette.ts). The pit is the
  lit stage; the world sinks into blue-violet away from it. Colours are deep and saturated like glazed enamel, never pale or evenly bright. Every block is a
  rounded, thick toy: soft bevel, a clean line of light on the edge facing the sun, darker foot, a few large details instead of many small ones.
- Phone portrait; desktop fills the window (docs/DESIGN.md "Screen").
- three.js, lazy chunk only for this game. Orthographic-ish tilted camera; pinch/drag to look a little, recenters itself.
- **Cel shading** done properly: MeshToonMaterial with a 3-band gradient map, hue-shifted (warm lights, cool coloured shadows,
  never black), inverted-hull outlines (thin, darker tint of the object's own colour), rim light, soft blob shadows (no
  real-time shadow maps on phones). Rounded "toy" shapes with bevels; small surface detail where it reads (pebbles on sỏi,
  facets on crystal, rivets on metal) — cute mini, not low-effort flat boxes.
- Performance: InstancedMesh per material, ≤ 1 draw call per terrain type, DPR cap 2 (1.5 on weak devices), adaptive quality
  (frame-time probe drops outlines/particles first), render only while something moves, 60 fps target on a mid Android.
- **Explosion feel** (anticipation → impact → aftermath): short wind-up (bomb squash, fuse spark), 1-frame white flash,
  hit-stop 40–120 ms by size, camera shake scaled by tier, debris chunks with gravity and bounce in the layer colours, cel
  smoke puffs (round toon blobs that expand and fade), shockwave ring on the ground, terrain strata revealed, coins pop out and
  fly to the counter. Bigger tiers add: screen-space ripple, longer smoke, light bloom on the core (no glow on UI).
  T5 nuke: slow-motion beat, flash, mushroom cloud, long rumble.
- Pieces: the existing highlighter-ink palette as glossy toy tiles; line clear = ink sweep then tiles pop into the pit floor.
- UI (energy bar, inventory, Kích nổ, Xưởng) in DOM, styled with the v3 look; energy bar fills with ink; full charge pulses once
  (no idle loop).
- **Sound**: explosions from the user's own recording `assets-src/sfx/explosions-user.mp3` (user approved using it): slice the
  ~10 blasts (silences ≈ 3.3, 11.3, 13.2, 15.0, 17.3, 20.9, 25.0, 29.6, 33.8, 43.5 s), trim, normalise, mono Opus/OGG ~64 kbps,
  lazy-loaded; random pitch ±5% and variant choice per blast; big tiers layer two of the recorded variants (one pitched down) for weight; the last long blast
  (≈ 35.6–43.4 s, with echo) is the T5 nuke. No synthesized explosions (user rejected them).
  Other cues synthesized (place, line clear, energy charge, answer right/wrong, coin, Xưởng buy) — load the sound-design skill.

## 8. Every run different (user: "vô cứ kịch bản y chang vậy thì chán… phải có các kiểu chơi khác nhau")
Variety comes from choices at the start and discoveries during the run. None of it changes how often questions come
(energy-rate modifiers stay within ±20%) or the phá đảo rule: learning stays the spine.

**Run start (one screen, 2 taps):** pick 1 of 3 random **mỏ** (biome card with a tiny 3D thumbnail), then 1 of 3 random
**lối chơi**. "Mỏ hôm nay" = fixed daily seed, biome and lối chơi, local record.

**Biomes (6)** — each = terrain mix + one hazard/twist + own palette and 2–3 props, all inside the game's night mood:
| Mỏ | Twist |
|---|---|
| Đồi cỏ | balanced; the first run is always here |
| Sa mạc | sand cells collapse into the pit when blasted beside it (fill 1 cell); twice as many chests |
| Núi băng | ice spreads blasts; Bom lăn and Bom nảy travel twice as far |
| Núi lửa | hot rock: breaking it leaves lava that explodes again next turn; fire ore pays ×2 |
| Mỏ cổ | ancient walls (hard) hide relic vaults |
| Rừng nấm | glowing mushrooms bounce bombs; they regrow slowly at the edge |

**Lối chơi (8, offered 3):** Thợ mỏ (+50% coins from ore) · Pháo thủ (2 correct in a row → offers +1 tier; bar 20% slower) ·
Kiến trúc sư (lines ≥ 5 give ×2 energy) · Nhà giả kim (Xưởng 30% cheaper) · Kẻ liều (all rewards ×2, only 1 rescue) ·
Thủ kho (+1 bomb slot) · Học giả (3 correct in a row → pick an extra bomb) · Thợ săn (chests twice as common).

**Cổ vật (relics, 24, max 6 held):** passive rules found in chests (blast the chest) or rarely in Xưởng; designed for synergies
with bomb families and lối chơi. Starting list (tune in playtest; one registry entry each, one test each):
Ngòi kép (bombs explode twice at 50%) · Mạch ngầm (each line clear damages the pit edge by 1) · Bản đồ cũ (reveals chests) ·
Đá nam châm (coins fly to you, +10%) · Thuốc súng ướt (timed bombs wait 1 less, ×2.5) · Lõi lạnh (ice never stops chains) ·
Búa thợ (first hit on metal counts double) · Sổ tay (a wrong answer's item comes back 1 slot sooner and pays +20 coins when later right) ·
Kính lúp (blast preview shows coins inside) · Hũ vàng (keep 10% coins as interest each burst) · Cầu vồng (lines of one colour ×2 energy) ·
Khuôn đúc (every 5th piece is a 1-cell) · Dây cháy chậm (chains get +1 link) · Cát lún (sand/soil is 1 layer softer) ·
Đá lửa (fire ore spawns +50%) · Tổ ong (hexagon of 3 armed bombs detonates as one T+1 bomb) · La bàn (Tên lửa homes on chests) ·
Nấm phát sáng (mushroom bounces add +1 damage) · Đồng hồ cát (+1 question in every burst, no extra charge) · Mũ bảo hộ (+1 rescue) ·
Mảnh sao (T5 offers start one tier earlier) · Xẻng gãy (+1 piece choice in tray when stuck) · Gương (Nhân bản copies twice) ·
Hạt giống (destroyed terrain sometimes becomes a coin sprout).

**Terrain discoveries:** chests (relic or bomb), rare ore veins, hollow rocks holding a bomb (chain fuel), springs that soften
nearby terrain, fossils (go to Sổ mỏ). Placed by seeded noise so every run's map differs.

**Side contract (1 per run, pick 1 of 3 or skip):** e.g. reach a marked corner, open 3 chests, chain 5 correct answers,
clear a 6-long line → reward: a relic.

**Độ sâu (ascension) 1–10:** unlocked by phá đảo; each level adds one rule (harder outer rings, −1 rescue, bar −10%, fewer
chests, Xưởng +20%…). Records per depth. This is the long-term goal.

**Sổ mỏ:** replaces Sổ bom: bombs, relics, biomes, fossils discovered, with turntable previews.
