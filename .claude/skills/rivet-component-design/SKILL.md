---
name: rivet-component-design
description: Use when designing, mocking, building, restyling or reviewing a component in libs/ui or libs/cdk, or its states, transitions, morphs, gestures, numbers or empty and resting faces. Also when one feels mechanical, abrupt, laggy, jumpy, too plain or too much, when parts appear from nowhere, or when an older component should match the newer ones.
---

# Rivet component design

A component is one object that changes, not a set of screens that replace each other. Everything on it stays, moves, turns into something or leaves; nothing blinks in or out.

`DESIGN.md` holds colour, type, geometry and motion tokens. This skill holds what turns them into a component that feels alive and still quiet. Helpers, numbers and Safari traps: [references/recipes.md](references/recipes.md). Read it before writing code.

## Order of work

0. Parts, children, hooks, icons and words an app can replace: `rivet-component-architecture`, together with this one from step 6 on.
1. **Look for what exists**: `libs/cdk/{gestures,effects,text-transition,morph}`, a ui component that already does half of it. Same behaviour, other look or size: variant or preset. New behaviour a person has a name for (a countdown, an undo): own component, built from the parts that exist.
2. **Fill in the change table** (below). Gaps in it are the design work.
3. **Mock it**: one page, real copy, all states reachable by hand, light and dark, 390 px. Theme: `@rivetjs/ui` styles as they ship today, also when a new look is being designed elsewhere. No library code. Small parts in it (menus, tooltips, switches) use the shipped classes, never a hand-drawn likeness.
4. **Film it** (`scripts/film.mjs`), look at every change in still pictures, try it by touch in the iPhone simulator. Fix, then show the person the page and give the link.
5. **Notes**: every note is also a question about the rest of the set: does the same flaw sit in its siblings? Update the page before answering.
6. **Build only after a clear go**: behaviour in cdk as `attach<Name>(element, options) → controller` with parts by `data-*`, look in ui, short spec in `docs/design/specs/`.
7. **Film the built one against the mock**, colours too: token names drift (white tick → black, white ring → blue). The first example of the docs page shows the main options. Then the gates (`rivet-intake-gates`), docs (`rivet-docs-sweep`), first touch on a cold page (`rivet-cold-repro`).

A small fix to one transition starts at step 2 with one row, and ends with the film.

## The change table (required, before code)

One row per change a person can cause or see, all six columns, also in the plan or spec you hand over: merging "leaves" and "comes" into "what changes" hides exactly the parts that blink. "Fades" is an answer only for a part with nowhere to go.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Send → sending | pill, amount | label up 7 px, 110 ms | spinner, out of the button closing to a circle | label, then width, 0 / 60 | width turns back at its speed |

Rows that get forgotten, always include them:

- **At rest**: nobody touched it for a while. What is worth showing? Does it repeat a number three times or leave an empty area? What stops moving?
- **Waiting, failed, done**: anything that leaves the page can fail. Asked and answered look different (pale until the device or server agrees). Failure keeps the input and offers another try. Done is seen, not only announced: the full success ending (recipes) for what sends, pays or cannot be taken back, a tick or a changed word for the rest. Progress reaches its end before it leaves.
- **The words**: every label, status line and icon that changes gets a row, like any other part.
- **The numbers**: value up, value down, one digit more, unit change.
- **First picture**: complete from the server, no entrance.

## Rules

**Look**
- A control is checked on every ground it can stand on: page, surface, second and third surface, cell, popover, picture, in both themes. One fixed grey is right on one of them only.
- Flat and quiet: one accent, soft neutral fills, no metal, gloss, drawn machines, decorative gradients or glow. Moving light (`Veil`, `BorderBeam`, `Aurora`, orb) belongs to voice / AI parts, or carries a state somebody has to read (warm = heating, blue = cooling, green = reached).
- Plain is cured by motion of parts that are already there (marks grow near the finger, the arm becomes a clock hand), never by more material.
- Handles and grips are quiet grey, accent on hover, focus and drag. Radii nest (`DESIGN.md`), a round button sits in a round end. When a part gets another height, work out its radius, side padding, icon and focus ring again. Light is softer in the light theme than in the dark one.
- Colours a person may want to change are props or CSS variables; everything else is derived from those few.
- Concrete copy: "Then 22° for the evening", not "Holding". No greeting lines in demos. Demos fill a phone screen.
- No template look: words, icons, avatars and badges that would fit any other product go. The list, what to use instead and what stays: [references/signs.md](references/signs.md).

**Motion**
- New parts grow out of, split off or slide from under the part that caused them, and go back into it. If there is no such part, 6 to 9 px of travel with the fade, in the direction of the change.
- Things that change together do not all start together: cause first, consequence after. Letters 11 ms apart, digits 26, related numbers 65, tiles 20 to 40. Whole change: ≤ 300 ms for words, status and anything used all day; ≤ 500 when a shape turns into another or a part crosses the component. Counted until it looks finished; the last pixel of a spring does not count.
- Old words are out of the way before new ones are readable: never two texts on top of each other.
- Open and close are springs with different tempers: growing loose, shrinking tight. Bounce that should be seen on a small icon is a real hop, not 5 % of scale.
- Any motion can be turned around halfway, from the place and speed it has. A second press never restarts it.
- Continuous motion slows down and stops at rest, off screen and in a hidden tab: 0 frames per second.

**Numbers**
- A digit keeps its place and width. Decimals that come and go are always there, small. Only changed digits move, all of them one way: up when the number grows, down when it shrinks, also for a number inside words and for one that changes ten times a second. `rollNumber` / `swapText` do this; never choose a way per digit.
- While a finger drags, numbers follow at once: no delay, no roll queue.

**Touch**
- Follows from the first pixel, 1:1, relative to where it was grabbed. Friction and springs start on release, with the speed of the release.
- At least 44 × 44 px to hit on touch, whatever it looks like (`touch-target`).
- The page does not move during a gesture; a scroll that starts on a control changes nothing. Controls act when the finger lifts. A wheel turn belongs to whoever it started on.
- Clockwise, right and up mean more, in RTL too for dials.
- Thresholds use distance and speed. Past the end it resists, it does not stop dead.
- Same keys everywhere (user 2026-12-29): arrow = one step, Shift + arrow = page key (`pageKey`, `bigStep` from `@rivetjs/cdk/keys`), Home / End = ends. Lists with several choices: Shift + arrow or click = range, Cmd / Ctrl + click = one more, Cmd / Ctrl + A = all, Escape = none.
- Every gesture has a button and a key that do the same. Gestures that block text selection come with a copy button. Progress is exposed (callback + CSS variable) so people can hang their own motion on it.
- Hold and slide to confirm only where an accident costs something; explain on a short press.

**Any style**
- The script knows no font, size, spacing, padding, border, radius or colour of ours: it reads them from the element at the moment it needs them, and again after a font load or resize.
- Animate the original (mask, transform). If a copy is needed, clone the real element with its computed styles and let the browser lay it out; a copy swapped for the original at the end is seen as a jump, most of all in Safari.

**Widths**
- A component answers to its own width, not to the window's: container queries, or a measured element. A phone, a tablet in split view and a narrow card are the same case.
- Say what gives way first, before code: which part steps back, at which width, into what. A column that would leave the main content less than about 420 px lies over it instead of squeezing it.
- What lies over covers everything below: no number, mark or icon of the lower layer shows through.
- A phone gets every part and option the desktop has, in another place, not fewer. Side panels mirror each other and come from their own edge.
- Text wraps, or ends in "…" where the whole name can be read elsewhere. It is never cut by an edge.
- Between phone and desktop is where it breaks. Look at 480 to 900 px with everything open, not at two sizes.

## Reviewing an older component

Fill in the change table from its code, then film it: the empty cells and the blinks are the findings. For the still picture go through [references/signs.md](references/signs.md) and run `scripts/signs.mjs` over its examples, phone, wide and dark; open every hit before you write it down. One table, worst first, no compliments:

| What a person sees | Now (`file:line`) | Change to | Kind |
| --- | --- | --- | --- |

Kind = look, words, motion, touch, state, number. Mark what you saw on film and what you only read. Findings a person would notice come before token and size corrections. Propose the two or three biggest as a side by side mock, old and new, before touching shipped code.

## When somebody says

| Words | Usually means | Do |
| --- | --- | --- |
| mechanical, abrupt | fixed duration, all at once, release speed lost | spring from the release speed, offsets, parts bend or lag a little |
| from thin air | part has no origin | make it grow out of its cause |
| too simple | static between states | let existing parts react |
| too much, silly | material, glow, literal drawing | take it away, keep the motion |
| jumps, unsettling | width or place changes | fixed slots, reserve the longest text |
| all at the same time | no order | cause first, then the cascade |
| laggy on iPhone | script draws every frame, or filters | sampled spring as browser animation, transform and opacity only |
| shifts sideways | rounding or a second transform | film it, compare edges in pixels |

## Before saying it is done

Show, do not claim:

- Film of every row of the table, light and dark, plus one interrupted halfway. You looked at each picture.
- Corners: `node .claude/skills/rivet-component-design/scripts/corners.mjs <built site or url> <path…>` finds boxes that do not nest. Fix every one within 12 px of the outer edge; circles stay circles.
- Signs: `node .claude/skills/rivet-component-design/scripts/signs.mjs <built site url> <example ids>`, also `--dark` and `--width 1280`. Name the hits you keep and why.
- iPhone simulator: drag, flick, tap, scroll that starts on it, anything in 3D, clipped or blended.
- Every width from 320 to 1200: `node .claude/skills/rivet-component-design/scripts/widths.mjs <url or file> --do 'click:<sel>'` once per open state. It names text that is cut, texts on each other and sideways scroll. Then look at a few pictures (`--out <folder>`), it cannot see a cut icon.
- 390 and 320 px, RTL, reduced motion, keyboard, longest text, failure path.
- Other styles: one page with ten or more variants (serif, mono, 24 px bold, wide letter spacing, large padding, thick border, radius 0 and full, RTL, zoom 1.25). Picture at rest against the first and last moment of the motion, pixel by pixel, in Chrome and on the iPhone simulator.
- Every docs example of the family, not only your own cases: each row pressed for real, each open / close looked at frame by frame, for overlaps and also for things that jump, blink or vanish in one frame, and for icons that something invisible covers.
- The mock beside the built page in the same state, content included: logo, avatar colours, counts, search. A correct component with a grey demo reads as "the mock was nicer".
- Frames per second at rest: 0. Script time per frame while dragging, also with the processor slowed ×4.
- What you did not test, by name (real phone, Firefox, screen reader).
