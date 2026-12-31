# Design language of the machine

The home page is one crooked, always-running house full of machines, drawn in ink and thin
watercolour. This document holds the rules it is drawn, painted and moved by. Read it before drawing
anything new.

**How to use it**

1. A design change is decided with the owner first, then written here, then applied everywhere the
   rule holds: the overall view, the lens, every room and every fallback.
2. A new room is made with the functions named here. If something is missing, add it to the shared
   kit, not to the room.
3. If the drawing and this document disagree, that is a bug in one of them. Ask which one.

Until the redesign replaces the home page it lives at `/lab/house/` (EN) and `/lab/house/tr/` (TR).

## 1. The idea

- **One house, one machine.** Six parts, one per section. The work of one part sets off the next:
  coal makes fire, fire makes pressure, pressure turns the wheels, the wheels drive the press, and
  what it prints flies away.
- **A place to explore, not a page to scroll.** Never a linear sequence of sections.
- **Little text.** The drawing tells the story. Text appears where somebody asked for it.
- **Inspired by Mattias Adolfsson, never copied:** crooked architecture, thin nervous ink, thousands
  of small things, dry humour. Light steampunk: pipes, valves, gauges, gears, rivets, belts.
- **Inviting to people who don't write software.** No jokes that need code to be understood.
- **Everything is drawn by code.** No image files, no animation or graphics library.

### What it must never look like

| Avoid                                         | Instead                                          |
| --------------------------------------------- | ------------------------------------------------ |
| Glossy, plastic, gradient-shaded surfaces     | Paper, thin paint, a few pen strokes             |
| Vivid or evenly filled colour                 | Mostly water; colour comes where somebody looks  |
| Thick, round, childish outlines               | A thin unsteady pen, lines that overshoot        |
| A close-up in another style ("a second hand") | The same functions, with a finer pen             |
| Straight, aligned, symmetrical building parts | Everything leans a little                        |
| Decoration without a function                 | Pipes that lead somewhere, gears that mesh       |
| Spiders and cobwebs                           | Old, patched, mended things                      |
| Things that pop in or out                     | Things that grow, unfold, fall, or are pulled in |

## 2. Line

- **Ink** is `#2b2622`, never pure black. **Paper** is `#f8f3e7`, never pure white.
- **The unsteady hand:** lines go through `ink()`, `sketch()`, `outline()` or `stroke()`. `sketch()`
  draws a line and usually part of it once more beside it. `outline()` draws each side on its own, so
  corners cross a little. Don't draw plain canvas lines.
- **Hierarchy:** outlines are about three times as heavy as the marks inside them (roughly 1.1 to
  0.38). Beams and the silhouette are heaviest, texture is lightest.
- **The pen follows the distance.** `nib.scale` is 1 from afar and 0.3 at a door. Line widths are
  multiplied by it, so a close view shows a finer pen, not a magnified thick one. People drawn close
  by use 0.42.
- **Repeatable chance:** everything takes a `seed`; the same seed gives the same line. An addition
  gets its own seed or its own `random()`: drawing from an existing one changes everything after it
  (that is how the engineers once swapped moustaches).

## 3. Shading

- Shade with **short parallel strokes** (`shade()`, `hair()`), never with gradients, blur or a dark
  transparent layer.
- One direction per surface. Strokes thin out towards the light (`ease`).
- Hatching belongs: under roofs and shelves, on the shaded side of pipes and round things, behind
  glass, along wood grain. Leave most of a surface empty.
- Clothes, faces and fur get **few** strokes. A shirt with too much hatching looks dirty; Dürüm's
  dark stripes are the exception and stay strong.
- Strokes on a bent pipe keep their distance from each other, also in tight bends.

## 4. Paint

- Eight thin colours, in `tint` (`pen.ts`): earth `#c9a56a`, rust `#b9694a`, slate `#7d93a3`, moss
  `#8f9a6b`, rose `#c98f86`, bone `#ddceb0`, plum `#8d7f97`, brass `#c2963f`. Don't add one without
  updating this list.
- **Materials:** wood is earth, brass parts are brass, iron and glass are slate, roofs and boilers are
  rust, plants and lamp shades are moss.
- `water()` paints with more water than pigment: it pools, leaves dry spots, misses the line a little
  and dries with a darker rim. Small things use `brush.near`, which keeps the paint by its line.
- Small or moving things take a flat tint at about 40 % (`66` as alpha) over paper.
- **Colour is a reward for looking.** From afar the house is pale (about 30 %); where the visitor
  looks, paint spreads over the part. Moving things follow the same value, `m.wet(id)`, so that no
  red handle shouts from a pale room.

## 5. Near and far

There is one drawing. The overall view, the lens and a room are looks at it from different distances.

- **From afar** a room shows its silhouette, one large machine, its door and its keeper.
- **Close by** the same room shows screws, gauges, labels, notes and stains. They go on `s.fine`
  (`tiny()`, `near(s)`), so they are never clutter in the overall view.
- **Details arrive smoothly.** Each mark has its own moment, spread by size over the whole way in, and
  grows from a thin line. Nothing appears all at once at the end.
- Small moving parts use `close(x, y)`: nothing from afar, everything close by or under the lens.
  Works behind a window that can be made out from afar always turn.
- Every room gets details in the same measure: roughly one or two pipe runs with a valve and a gauge,
  one window with gears, a counter, some rivets, and three to five traces of the people who work
  there.

## 6. The mechanical kit

`works.ts` holds the parts; `details.ts` places them.

| Part                       | What it is                                             |
| -------------------------- | ------------------------------------------------------ |
| `run`                      | A pipe with collars at its bends and clips on its way  |
| `gauge`, `valve`, `spring` | A dial, a wheel to turn, a coil                        |
| `rivets`, `hatch`, `wires` | A row of rivets, a window into the works, sagging wire |
| `counter`, `loose`, `tiny` | A number counter, a lone gear, any small shape         |
| `train`, `belt`, `piston`  | Moving: meshing gears, a belt, a piston                |
| `puff`                     | Moving: a little steam, where a pipe ends or leaks     |

Rules: pipes start and end somewhere. Neighbouring gears turn in opposite directions, at speeds that
fit their teeth. Steam only comes from something that could steam.

## 7. People and animals

**Engineers** (`engineers.ts`): small, stout, long rosy nose, dots for eyes, moustache, coat in one
flat tint, paper-white arms and legs, round hands. Hats: cap, bowler, helmet or a few hairs. Goggles
and patches are extras for close views.

**The chief** (`portrait.ts`, `paintChief`) is Onur, drawn by the engineers' recipe: dark, full hair
without gaps, glasses, a **light** beard, a small earring, a pencil with a tip behind his ear, a plain
grey T-shirt with little hatching. He writes with the right, nearer hand and drinks coffee with the
left.

**Dürüm** (`portrait.ts` in the office, `cat.ts` elsewhere): tabby, green eyes, strong dark stripes,
ringed tail, white chest. There is only one Dürüm: while the cat is in the office, it is nowhere else
(`busyInOffice`).

Hands hold things: a hand is drawn over what it grips, and arms start at a shoulder that makes the
reach believable. Check every pose at the closest view.

## 8. Motion

- **A film drawn by hand:** what moves is worked out 24 times a second (12 on the simpler level). The
  camera and the lens follow the screen's own rate, so looking around is always smooth.
- **Cause and effect.** A lever goes down, _then_ the pipe rattles, _then_ the paper falls. Never move
  two related things at the same moment.
- **Weight.** Things speed up, overshoot and settle: `soft()`, `between()`, `visit()` (there and back),
  `round()` (repeating jobs). No linear motion except for belts and gears.
- **Jobs have pauses.** Someone works, looks up, scratches their chin, drinks. Rounds have different
  lengths, so the house never moves in step. No nervous wiggling.
- **Reaction to the visitor** is small: a keeper notices, a needle rises, paint spreads.

| Moment                       | How it moves                                                              |
| ---------------------------- | ------------------------------------------------------------------------- |
| Opening                      | Sign, then the house from the ground up, then its paint                   |
| Room signs when clicked      | Knocked back, swinging out within 2.4 s                                   |
| Small labels under the sign  | Swing for 1.1 s; the link opens after 0.32 s                              |
| Switch for the CV            | Quickly down, slowly up; the roll drops from the pipe and bounces         |
| Speech bubble                | Grows out of the mouth in 0.45 s; between answers its height eases 0.38 s |
| CV roll after a visitor left | Dürüm comes up after 2.6 s, pushes it at 4.4 s, and leaves                |

`prefers-reduced-motion` gives the still level: the picture is complete and only changes where
somebody touches it.

## 9. Pointer

- **Lens means look, hand means click.** Over the drawing the pointer is a brass magnifying glass
  (2.3×). Over anything clickable it becomes the drawn hand. There is no lens between labels.
- Everything clickable can be reached and used with the keyboard and has a visible focus ring. Escape
  leaves a room.

## 10. Signs, words and buttons

- **Name boards** hang outside the house from arms that visibly touch the building, large enough to be
  read from afar, each made of what its room has plenty of.
- **Lettering:** words that are part of the drawing use the pen alphabet (`letters.ts`). Text to read
  uses **Shantell Sans**, checked for Turkish letters (ş ğ İ ı). A new font must have them too.
- **Buttons are planks** nailed to the wall (`plaques.ts`), slightly tilted. Answered questions turn
  grey with a line through them; the open one is warmer.
- **Text sits on an opaque surface** with WCAG 2.2 AA contrast.
- **Tone:** first person, short, dry, friendly. No sales language, no invented facts. Turkish and
  English say the same thing, each in its own natural words.

## 11. Speed and simpler levels

The picture is the same for everybody; weaker machines are asked for less.

| Level   | When                                           | What changes                              |
| ------- | ---------------------------------------------- | ----------------------------------------- |
| `full`  | Default                                        | 24 drawings a second                      |
| `light` | Below 25 frames a second for a while           | 12 drawings a second, slightly less sharp |
| `still` | Still too slow, or reduced motion is asked for | Moves only when touched                   |
| `plain` | No WebGL2                                      | One still picture; doors still work       |

Try one with `?level=light`, `still` or `plain`.

- **Budget:** 55 frames a second or more on the owner's laptop at rest, under the lens and on the way
  into a room. Chromium first, then Firefox; phones and Safari are still to come.
- Measured on 2026-12-31 with all details (1400×870 at 1.5×): Chromium 61 in all three; Firefox 61 at
  rest, 60 with the lens, 58 on the way in and out. A slow device has not been tried yet.
- Still things belong in the still drawing, made once. Only what really moves goes into `drawMoving`,
  and only where `m.sees()` says it is visible.
- For moving things, clip shapes must be convex and colours written as `#rrggbb` or `#rrggbbaa`.

## 12. Where things are

All in `src/effects/machine/` unless noted.

| File                                         | Holds                                                 |
| -------------------------------------------- | ----------------------------------------------------- |
| `ink.ts`, `pen.ts`, `live.ts`                | Pen, hatching, paint; the same for moving things      |
| `parts.ts`, `props.ts`, `doors.ts`           | Walls, roofs, windows, pipes; clutter; doors          |
| `works.ts`, `details.ts`                     | The mechanical kit and where it is used               |
| `house.ts`                                   | The whole house: rooms, machines, everybody's work    |
| `corner-office.ts`, `office.ts`, `talk.ts`   | The office: still, moving, conversation               |
| `engineers.ts`, `portrait.ts`, `cat.ts`      | Everybody who lives there                             |
| `sign.ts`, `signs.ts`, `labels.ts`           | Main sign, room signs, small labels                   |
| `plaques.ts`, `letters.ts`                   | Planks, bubble; pen alphabet                          |
| `visit.ts`                                   | Lens, camera, levels, timing                          |
| `stage.ts`, `geometry.ts`, `plate.ts`        | The WebGL side                                        |
| `*.worker.ts`, `plain.ts`                    | Drawing away from the page; the version without WebGL |
| `src/components/lab/House.astro`, `texts.ts` | The page and its words, in both languages             |

## 13. Checklist for a new room

1. Agree on the idea with the owner: what is the machine, what does it have to do with the content,
   what can be touched?
2. Draw it with the shared functions; reuse the kit; own seeds for everything new.
3. Look at it from afar, under the lens, halfway in and at the closest view, next to a finished room.
   Does it look like the same hand on the same day?
4. Does every detail arrive smoothly and every movement have a cause?
5. Way in, way back, Escape, keyboard, reduced motion, all four levels, both languages.
6. Measure Chromium and Firefox. What costs too much speed doesn't go in.
7. Update this document if a rule was added or changed.
