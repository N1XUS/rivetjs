# Tabs and pages (2026-12-24)

- Status: built: the mark, `Tabs`, `Segment`, `ToggleButtonGroup`, `Pagination`.
- Code: `libs/cdk/selection-mark` (mark, pulling, group), `libs/cdk/tabs/motion.ts` (panels, finger), `motion-room.ts` (height), `motion-seam.ts` / `motion-types.ts` (what the component says to it). ui: `tabs-motion.ts`, `segment-motion.ts` load it on demand. Mock and change table: `.artifacts/ui-components/tabs` (`TABLE.md`).
- Idea: **one mark moves, everything else hangs on it.**

## The mark

- A window from the start to the end of the mark on a second copy of the words: a word is dark exactly where the mark covers it. Two layers with hidden overflow, moved by transforms; the copy is pushed back by the same way.
- Window and copies exist for one flight, at the end of the list: `inert`, no id, role, key, name, test id, indicator. At rest and in the server output: the indicator inside the chosen item, nothing else.
- Critically damped, pace 24 (stiffness 576, damping 48): looks finished at 260 ms. The front edge starts with 45 % of the speed the whole way needs.
- Another choice on the way: from the place and with the speed it has. No queue.
- Our own mark is flat: no shadow. A mark that lets the track through is painted with the track under it, or the plain words would shine through.
- Line form (indicator lower than half the item): glides alone, the words change their colour themselves (120 ms).
- Items that change their width with the choice (`segment-icon-expand`): items, mark and painted track on one clock; an item that grows is cut where its old end was.
- Pulling: from the chosen item, horizontal lists, only when all items fit. 5 px start it. 1:1, width of the item under it catches up (stiffness 1600). Chosen on release.
- Lands at once when items come or go, or change their size on the way; jumps in a list that wraps, when the other item is on another line.

## The styles are the app's

- Nothing of our looks is in the script. Places, corners, frame, colours, scale are read from the elements when something moves, and again at the next choice; a change on the way (font loaded, resize) lands the mark at once.
- Copies are clones of the items with their classes, laid out by the browser. What a rule by role, id or parent gives the chosen item and not its clone is read from the item and added.
- Flat mark (one colour, one solid frame on all sides, any corners): the window. Percent and `9999px` corners are turned into the pixels they have at rest. A frame is drawn twice, from the start and from the end; a see-through one is solid with an opacity, or the overlap would show.
- Anything else on the mark (gradient, picture, shadow, filter, frame that differs by side): the real indicator goes, under the words, without a copy. Items of different width then animate `width` for real.
- Window and mark stand on whole screen pixels, as boxes at rest do; words keep their fraction of a pixel. `zoom` and scaled parents are divided out, the finger stays 1:1.
- Checked: 25 looks in `tabs-styles.browser.test.tsx` (fonts, sizes, letter spacing, paddings, frames, corners, RTL, zoom, scale, half a pixel, long and wrapped words), first and last moment against rest.
- Does not hold: a growing item with bare text beside an icon has its new width at once; a word that is bolder when chosen gets bolder at once (moving it in both weights would need two layouts); round frames of the mark are a little softer at the corners in flight; a list or parent that is rotated; `writing-mode` up and down; content with a fractional height: what follows starts up to one screen pixel off, and lands exactly.

## Panels

- Old one leaves 16 px against the direction (pace 42), gone at 50 ms; new one from 16 px on the other side (pace 26), to be read from 65 ms. Never both. Vertical tabs: up and down.
- Both are the real panels. The old one stays through the exit state of React Aria: `inert`, no id, no role, over the new one, exactly where it was. A panel with `shouldForceMount` keeps its state, focus and scroll.
- Height: layout is the new one at once; the lower edge and what follows below move with transforms (pace 24). Real height (of the panel, cut at its edge) when a painted box ends below (the panel itself too), or the tabs are centred: the box of the panel stays at the tabs, both ways. A panel is cut at the edge when its children are blocks, at most 40; a panel of bare text is not cut.
- Panels that are to be seen all the time (`shouldForceMount`, styled visible) are left alone.

## The finger on the content

- Touch and pen, horizontal tabs, after 6 px sideways. 1:1, the next content beside it, the mark on the same share of its way.
- The next panel is rendered when the finger first goes its way (`state.beside`), not before; chosen on release: over 250 px/s in that direction, otherwise the nearer one. One tab a swipe; a flick while it slides goes one further. Disabled tabs are skipped.
- First / last: follows 30 % of the way.
- Left alone: links as tabs; a finger on something that scrolls sideways, a slider, an input, `[data-no-drag]`, anything with a `touch-action` that keeps sideways moves, a page with selected text.
- Nothing around gets something to scroll to: the flying mark stays inside the list, the tabs cut sideways during a swipe, and during a press only when the 16 px would pass the edge of their scroller (a cut takes shadows too).
- `isSwipeable` is on by default: touch only, and everything above gives way. The same prop and default as `Calendar`.

## Toggle groups

- An attached group paints one track (3 px room); a button that is not chosen is transparent, a chosen one paints itself and *is* the mark at rest. No element more, server output as before.
- One choice before and after: the gliding mark of above, with words in it. Everything else: shapes in one layer under the words, words change their colour themselves.
- Chosen buttons that touch are one shape, without corners between them. On beside one: grows out of it. On between two: both grow and overlap by a corner in the middle of the gap. Off at an end: back into the neighbour. Off in the middle: parts to both sides. Alone: grows from the middle and appears, 0.45 of the height smaller. Which old shape becomes which new one: the overlap in pixels.
- Pace 26. Changed on the way: from the place and speed it has.
- Detached: each one alone, also with one choice. The paint of a button that is not chosen stands under its shape as a plate.
- During the way the backgrounds of the buttons are lent transparent; the shape lands in the colour under the pointer (hover).
- No motion: shapes that are see-through over a picture and would overlap, anything but a flat look, reduced motion.
- Differs from the mock: an icon button is a pill (44 × 38 on touch, 36 × 30 with a mouse), not a circle, and the group is 6 px wider than before.
- Sizes: mouse as before (36, `sm` 32, `lg` 40; below `md` 40, 36, 44); touch 40 → 44, `sm` 36 → 40, `lg` 44 → 48; at least 44 px to hit.
- Cannot be pulled: with several choices a pull has no meaning, and the parts of one kind behave alike.
- Checked: 24 looks, 11 ways each, in `toggle-motion.browser.test.tsx`.

## Pages

- Only the form with `total`. With own `Pagination.Link`s nobody says when the page is about to change, and an app may make the numbers anew: works as before, no mark.
- The number of places is fixed: 7, or 5 where the pagination is narrower than nine circles. The markup holds the pages of both rows (`paginationPlaces`, two or three more buttons near an end), `data-only` and a container query choose: right in the first picture, no script, nothing measured.
- Containment takes the width of the content away from a parent that shrinks to it; `contain-intrinsic-inline-size` gives it back as the width at which the words fit (`sm` 26.5, `md` 30, `lg` 32.5 rem). Below that width the row stands in the middle.
- Words of Previous / Next below that width: arrows, the words stay for a screen reader.
- A gap is a button, five pages. When it goes with the focus on it, the current page takes the focus.
- Way (`selection-mark/pages.ts`, `pageSlide`): mark 26; numbers that stay slide by the change of their place, 26; one that has no place goes on by the same way and fades, 30; a new one comes from the other side. A gap comes and goes in its place. Far away: one place, against the direction. Changed on the way: from the place and speed it has, and what fades goes on fading.
- Nearest thing to a word that is dark under the mark: the words change their colour themselves (150 ms). Our mark is grey and the words keep their colour; an app with a strong mark and white words sees a dark number under the mark for some 60 ms.
- Numbers of four digits and more, or more than 7 places (`pagination--long`): all as wide as five digits, 5 places below 30 rem.
- Sizes: circle 36 (`sm` 32, `lg` 40), from `md` up 32 (28, 36) with a mouse; touch keeps 36 (32, 40) on every screen, 44 high to hit.
- Checked: 17 looks, 8 ways each, in `page-slide.browser.test.tsx`.
- Rows of the page belong to the app: example `pagination-waiting` (old rows pale after 120 ms, last page wins).

## Seam

- `motion` of the cdk `Tabs` and `ToggleButtonGroup`. Not given: nothing is loaded and nothing changes (headless).
- The component tells the module of a choice right before its items change (an effect made before they are), so the module sees both pictures also when it was loaded late.
- ui: on by default, `isAnimated={false}` = everything at once. `data-tabs-motion` / `data-segment-motion` / `data-toggle-motion` / `data-pages-motion` in the markup: the module comes with the component's code, which a built page loads and runs when it is idle (12.2 kB br for Tabs, 8 kB for Segment), so the first press or swipe of a resumed page moves.
- Reduced motion: the mark jumps, the content fades in for 120 ms.

## Sizes on touch

- Pill tabs 32 → 36 in a track of 44 (40 before), the whole 44 to hit. Line tabs 32 → 44. Segment 32 → 36, `sm` 28 → 32, `lg` 40 → 44, each at least 44 to hit. Mouse as before.
