# Taste kit: how this client likes things to look

You are designing a **multiple-choice test website** for the same person who owns Noteri, a Vietnamese study notebook app.
This kit passes on his taste and the working method behind the logo and icons. It is not a template: **invent your own logo,
layout and signature idea.** The site should feel like a sibling of Noteri, not a copy. Talk to him in Vietnamese, short.

Look first: `anh/01-tong-quan.jpg`, `icon/bang-icon.png`, `logo/khoi-1024.png`. Then read on.

## His taste, from what he actually said and picked
| Likes | Rejects |
|---|---|
| Solid (filled), bold icons that are recognised at once | Thin outline icons, over-detailed or wrong-metaphor icons |
| A selected state that is obvious: rounded square, tint plus ring | Selection shown only by a slight colour change |
| Seeing a real preview of the result before choosing | Long forms of chips and circles with no preview |
| Shape tells the kind: notebook, PDF, note each have their own silhouette | Everything as the same white card with a label |
| Blue, but a blue of its own, with a background effect that is light yet strong | Default app blue; ruled lines, grids or dots behind the page ("low effort") |
| Minimal, premium, with one beautiful detail | Flat stock geometry, literal logos (backpack, book, pencil), AI-looking art |
| Few words, no repeats | The same title twice, counters nobody needs, streak pressure |
| Fast and stable, no lag | Decoration that costs smoothness |
| Text small enough to show more content in dense views | Big type that wastes the space for content |

## Icons
- Set: **Phosphor, `fill` weight** (MIT, licence included). `icon/dac` = tools and quiz actions, `icon/mon-hoc` = subjects. More: phosphoricons.com. In Noteri itself the
  tool dock uses fill; folders and small interface icons use Phosphor Bold. He says he likes the solid ones, so lead with fill here.
- One family and one weight per area. All icons in one flat colour (`currentColor`); colour carries meaning, not decoration.
- Pick the plainest metaphor people already know. Test: can he name it in half a second at 20 px, without a label?
- Around 25 px inside a 44–48 px target. Align by eye, not by box: a triangle or pen needs a nudge.
- Colour or state goes next to the icon (a short bar under the pen in its ink colour), not inside it.
- If you must draw one yourself, match the set: solid mass, round corners, one cut-out for the detail. Never mix in a second icon family, never use emoji as icons.

## Logo: the method (make a new one, do not reuse "Khối")
1. Write 12+ one-sentence ideas. A logo identifies, it does not explain: skip ticks, bubbles A B C D, pencils, caps, bulbs and brains unless the form is truly new.
2. Draw in solid black first, from squares, circles and whole angles. One owned detail, then remove something.
3. Test at 16 px, blurred, reversed, and on a home screen or browser tab. If the silhouette fails, no rendering will save it.
4. Only then add beauty: light, depth, a second tone. Flat geometry alone was called ugly; the same form with light turning inside its cuts was chosen.
5. Keep it sharp: edges as vector, only soft things (glow, shadow) as bitmap. He asked for this explicitly.
6. Show him 3–4 that differ in idea, not in colour, on one sheet: large, app icon, small sizes, with the name.

Example, `logo/khoi.py`: a square, two quarter discs taken out, an N is left. Each cut is filled with a sweep gradient turning around its own corner:
peach at the open side, through sky, to ink blue. Block in near-white, thin rim below, soft shadow. All numbers are in the file (its output paths belong to the Noteri project).

## Colour, surfaces, background
- Values in `tokens.css`. Warm paper ground, near-black ink, one strong accent, muted second colours used flat. Dark mode is designed, not inverted. Text contrast at least 4.5:1.
- Background in Noteri: one ink wash bleeding in from the top right corner, with drying rims, blue-violet near the drop and turquoise at the edge; the left and bottom stay clean
  (`anh/04`, `anh/05`). It is a prepared picture, so it costs nothing while scrolling. Find your own idea of that strength for the test site, and keep it away from the questions themselves.
- Gradients only when they depict light or material. No purple-pink meshes, sparkles, glass everywhere, or glowing borders.

## Layout and behaviour
- Rounded, soft, roomy: radii 12–28 px, clear hierarchy, one primary button per screen. Good type: Google Sans Flex in Noteri; any face you use must have full Vietnamese diacritics.
- Phone first, thumb reach, 44–48 px targets; then tablet and desktop with a real layout of their own.
- Simple first, details one tap away. Remember the last choice. Save by itself.
- Motion short and purposeful (about 150–300 ms, transform and opacity), respects reduced motion.
- Vietnamese copy: natural, short, friendly, no hype.

## For a test site in particular (suggestions, he has not approved these)
- `anh/02` shows an answer sheet he uses: tap fills the bubble, another tap in the same row moves the answer, tapping again clears it. Large targets, a quiet "11/18" counter.
- Common Vietnamese formats: 18/4/6, 12/4/6, 40/8/6 (multiple choice / true-false with a–d / short numeric answer), 40/16/12 for gifted-student exams, plain 50 A–D.
- Answering must be the calmest screen: question, choices, time, nothing else. Keep right and wrong readable without colour alone (icon plus colour).

## How to work with him
Show pictures, not descriptions; he decides on sight. Do small things without asking. When you have a clearly better way, do it and say why in one sentence.
