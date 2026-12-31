# DESIGN — look, motion, sound, words

v3 "Lụa và mực" (silk and ink). Source of taste: `docs/spec/v3-look.md` + `docs/ref/gu/`. Content is the hero, chrome recedes,
one thing stands out per screen; beauty from light, depth and motion, not decoration. Premium, calm, inviting to study.

## Do not
- No gradients, glow, neon, coloured shadows. Glass only as below. No emoji, blobs, noise, grid or ruled backgrounds.
- No helper paragraphs, "Tip:" boxes, tooltips on obvious buttons, onboarding. Labels are short nouns/verbs.
- No pill-shaped everything, "01/02" labels, monospace decoration, italic accent words, ALL-CAPS eyebrows, marketing hero.
- No confetti, mascots, arcade sounds, streak pressure, wordmark underline.

## Surfaces
- Themes Sáng, Lá, Đào, Oải hương, Đêm (names exact). Values only in `src/styles/tokens.css`; text pairs ≥ 4.5:1.
  Default follows system light/dark. Update `theme-color` and the swatches in `state/settings.svelte.ts` with the tokens.
- Yellow (`--mark`) = correct/progress; `--accent` = wet-ink blue; `--clay/--teal/--olive/--ochre/--plum` flat second colours.
- Background: silk picture `public/bg/{light,dark}.webp` (≤ 60 KB, `scripts/look/backgrounds.py`), fixed layer in
  `styles/backdrop.css`, tinted by `--bg`. App only; exported HTML stays flat.
- Glass (`class="glass"`, `lib/glass.ts`): floating layers only (sheets, menus, toolbars), never behind question text, max 2.
  Tiers solid → blur (28px, 16px on phones, solid tint while moving) → lens (rim refraction, `lib/lens.ts`); reduced transparency or a slow first frame drops a tier.
- Radius: card 20, control 14, chip 12, sheet 28. Elevation `--lift` (cards) and `--float` (sheets).
- Controls sit on `--well`; selected = tint + ring or filled accent, never colour alone.

## Screen (user decisions, 2026-12-30)
Phones: **always portrait** ("đừng làm màn hình ngang"). Computers: **fully supported** ("máy tính cũng sử dụng… làm cho máy tính cũng được").
- Never design or test a phone-landscape layout. The installed app is locked upright (`orientation` in the manifest). Games on a sideways phone show one line, "Xoay dọc máy để chơi".
- Desktop / laptop windows (≥ 900px wide, mouse or trackpad): a real desktop layout, not a stretched phone. Pages use the width (library grid, side panels where useful). Xếp khối fills the window: the 3D stage takes the full area (more terrain visible), HUD docked at the sides/bottom; mouse drag + wheel zoom + keyboard (1–3 pick piece, R rotate when a tool allows, Space = Kích nổ, Esc = menu).
- Tablets: portrait layout scaled up; landscape tablets use the desktop layout.
- Test widths: 360, 390, 768 (portrait) and 1280, 1440, 1920 (desktop).
- Old phone-landscape CSS may be deleted when a phase touches that screen.

## Type
Be Vietnam Pro (UI) and Lora (essays, long passages), vietnamese subsets. Scale 0.8125 / 0.875 / 1 / 1.125 / 1.375 / 1.75 rem.
Tabular numbers for scores and timers. Touch targets 44–48 px.

## Icons and brand
Phosphor, fill weight (bold for carets, x, arrows), one flat colour, inline in `ui/Icon.svelte`. App icon "Bậc": three stepped
cards (ink ground, honey and clay behind, white front with a yellow bar), drawn by `node scripts/icons.mjs` (+ `og.mjs`);
flat cut in `favicon.svg` and `ui/Logo.svelte`. Brand in headers = icon + "clinder", plain.

## Components
- Mode picker: tiles with a tiny preview (`ui/ModeArt.svelte`), big switches, segmented count, "Tất cả phần" opens its sheet.
- Answer rows (player, key, Lướt đề, print): full-width row, soft tint when correct, letter bubble filled, solid check;
  explanation in a calm block below. Print: tick + outline, readable in black and white (`ui/KeyRows.svelte`).
- Settings: grouped rounded blocks.

## Motion (every interaction animates; frequent ≤ 200 ms; transform/opacity/clip-path only; reduced motion → fades)
Tokens in `styles/motion.css`. No idle animation. The six signature moves:
1. Set card morphs into the picker sheet (View Transition, `lib/vt.ts`).
2. Mode tile blooms into the session (`lib/motion.ts`).
3. Choosing an answer: ink spreads from the tap and fills the row.
4. Next question: the study screen is a stack (two bare surfaces peek above). The top card flies off (finger drag or button), the one below rises; Câu trước brings the card back from the left (`views/Play/Deck.svelte`, `deal.ts`).
5. Theme switch: a circle from the toggle.
6. Result: the score rolls like an odometer; wrong questions are dealt in.
Everything else: press .97, sheets on a drawer curve, wrong answer shakes once, lists with FLIP.

## Sound (`src/lib/sound.ts`, synthesized — no audio files)
Every cue = band-passed noise tick (2–5 ms contact) + pitch-dropping triangle body (thock), low-passed, through a light
compressor. Character: short, dry, solid ("đặc"), low-mid. Never chimes, bells, arcade bleeps or reverb.
Single setting: Âm thanh on/off (Switch, next to Rung). Tune only in RECIPES inside sound.ts; keep every cue ≤ 200 ms except
complete/achievement (≤ 400 ms). Same event→cue map as before (press, select, check, error, forward/back, snap, drop, streak at 3/5/10...).
Haptics: `navigator.vibrate(8)` on correct, `[6,40,6]` on wrong (Android); own toggle "Rung".

## Words (Vietnamese, plain, friendly, never cute)
Use these labels (sentence case, no "!" spam, no emoji, no slang, no hype):
Thư viện · Tạo bộ mới · Dán nội dung · Mở tệp · Hướng dẫn cho AI · Sao chép · Tải về · Lưu · Xem trước · Bắt đầu · Tiếp tục · Kiểm tra · Câu tiếp · Câu trước · Nộp bài · Xem lại · Làm lại · Làm lại câu sai · Chia sẻ · Sao chép liên kết · Tải tệp HTML · Tải tệp nội dung · Cài đặt · Giao diện · Âm thanh · Rung · Cỡ chữ · Giảm chuyển động · Toàn màn hình · Gợi ý · Giải thích · Đúng · Sai · Đã thuộc · Nhớ một phần · Chưa thuộc · Xong · Xóa · Đổi tên · Nhân bản.
Set screen / v3 words: Chọn cách học · Bắt đầu · Làm tiếp · Nội dung · Lướt đề · Lật hết · Câu hay sai · In đề · In đáp án · Ôn thẻ · Nhớ · Chưa nhớ · Kỷ lục · Dán phần tiếp · Xem bộ mẫu · Tạo bộ đầu tiên · Lấy hướng dẫn cho AI · Gửi cho AI kèm tài liệu · Dán kết quả vào đây · Mở hết · Thu gọn · Che chữ · Toàn màn hình · Hôm nay · Tìm bộ câu hỏi.
Mode names: Luyện tập (practice) · Làm bài (test) · Ôn thẻ (cards) · Lướt đề (read). Essay modes: Đọc dần · Che từ khóa · Tự nhớ.
Empty library: one short line + the three primary actions (Hướng dẫn cho AI, Dán nội dung, Mở tệp). Nothing else.
Errors: say what happened + what to do, one line each. No blaming the user.
