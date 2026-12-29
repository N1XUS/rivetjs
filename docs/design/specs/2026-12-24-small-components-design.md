# Small components (2026-12-24)

Status: mock approved 2026-12-24 ("awesome"); both slices built. Mock = reference for look, motion, numbers: `.artifacts/ui-components/small/page.src.html` (local, gitignored). Base rules: `2026-12-23-touch-components-design.md` (layers, `attach<Name>`, gestures, Safari traps), `2026-12-23-voice-components-design.md` (orb).

## Set

| Component | cdk | Slice |
| --- | --- | --- |
| `RadialDial` | `radial-dial` | 1 |
| `UndoBar` | `undo-bar` | 1 |
| `TypingPresence` | `typing-presence` | 1 |
| `VoiceOrb` `shape` | `effects/orb-shapes` | 1 |
| `StoryViewer` | `story-viewer` | 2 |
| `Tour` | `tour` | 2 |
| `ZoomTile` | `zoom-tile` | 2 |
| `TicketStub` | `ticket-stub` | 2 |

## Shared

- cdk = `attach<Name>(element, options) → controller`, parts by `data-*`, options as getters, `destroy()` removes listeners + inline styles. ui = markup, classes, labels, who holds the state.
- Server markup complete; code comes with the first press / key; state changes by the app wake it.
- `gestures` additions: `glide(elements, change, { list })` (`list`: its bottom margin takes up the height change, so footer / card edge follow; everything whose place changes slides there from where it was, speed carried on; user of it: UndoBar, TypingPresence), `SpringOptions.samples` (a flight computed elsewhere: dial friction + spring).
- Flat: no gradient, gloss, glow. Light only in the orb.
- Reduced motion: finger still moves things, releases jump, no flights, loops stand still.

## RadialDial

- One component, native `input[type=range]` over it (name, keys, form, screen reader; `dir="ltr"`: right / up = more on every page).
- Props: `value` / `defaultValue` / `onChange` / `onChangeEnd`, `min` `max` `step`, `stepsPerMark` (default: at most 75 marks), `labelEvery` (marks), `unit`, `formatValue` `formatLabel` `valueText`, `color` (CSS colour or `(value) => colour`), `size` sm / md, `name`, `isDisabled`, `isSilent`, `isDone` (turning true sends one wave round the marks), `children` (under the unit).
- Scale 300°, from -150° to 150°; clockwise = more, also RTL.
- Turn = change of angle × min(1, r / (0.44 · R))² per coalesced event, from the first pixel (near the middle a small move stays small). Past an end: resisted, 25° at most.
- Release: friction `exp(-2.6 t)` down to 45° / s, then spring 260 / 27 to the nearest step (22 past an end). Whole flight sampled up front: knob = browser keyframes, marks + digits follow per frame.
- Only the ring turns (2026-12-25): a press in the middle (up to radius 54 of 144) or on what lies under the number is the page's: it scrolls; it only stops a glide.
- Tap on the scale (outside 0.62 of the radius) glides there, 140 / 24; tap inside only stops. Keys 380 / 34, from outside 300 / 26.
- Marks = spans, `--near` 0 → 1 (Gauss, 12°) grows them with `clip-path` (round ends stay round, no layout); a mark just passed shrinks back in ~0.3 s. Lit up to the pointer.
- Number: fixed slots of 1ch for the longest value (font size by their count, so 3 digits leave room for the handle), decimals small and always shown; changed digit slides 9 px, 150 ms (less when steps come faster, or it stays pale); key / outside changes cascade 26 ms, never under a finger.

## UndoBar

- `UndoBar` (row) > `UndoBar.Content` ⊃ `UndoBar.Trigger`; the bar is `UndoBar.Bar` ⊃ `Ring`, `Label`, `Undo`, `Commit` (own one: `bar={(bar) => …}`), words = `labels`.
- Props: `isDeleted` (value / Signal / accessor), `onDeletedChange`, `duration` 5000 (`Infinity` = no clock), `onCommit: () => unknown`, `onUndo`, `labels.failed`, `announcement`.
- States `idle → pending → gone`, `failed` = back with a reason.
- Row surface folds into the pill (one clipped layer, 360 / 30; back 320 / 28); rows below glide 320 / 32. Interruptible at any moment.
- Clock stops on mouse over, keyboard focus in the bar, hidden tab. Any number of rows at once, a clock each.
- `onCommit` exactly once per deletion: clock at 0 + row gone, or `pagehide`, or the row is removed from the page while it waits. Never after Undo. Rejected promise: row returns, reason shown + said once. `isDeleted` set to `false` after it is gone: row is shown again.
- Focus: keyboard delete → Undo; Undo → trigger; row gone → next row.

## TypingPresence

- One bubble that is dots first and the message later. In `ChatMessage.Body` (or any row): `<TypingPresence name="Mia" isTyping={typing()}>{text()}</TypingPresence>`.
- Typing → message: bubble grows from where it is (300 / 27), dots run into the first letters, words arrive 14 ms apart (all within 420 ms); rows glide.
- Typing → nothing: waits 50 ms for a late text, then row leaves 160 ms, rows close the gap, `onLeft` (app drops the row).
- New row in the browser: bubble springs out of its corner 420 / 24, avatar with it; server rows stand still.
- `role="status"` "Mia is typing" (`name`, `label`) once; message = plain text in the log.

## VoiceOrb shapes

- `<VoiceOrb shape="heart" />`, `<VoiceOrb shape={svg} />`, `<VoiceOrb shape={{ strokes, palette, move }} />`. Names: `circle` `smile` `sad` `heart` `star` `triangle` `bolt` `check`. Any other string = SVG or path data.
- Orb without `shape` pays nothing: `@rivetjs/cdk/effects/orb-shapes` is loaded with the first shape; until then the orb is a circle, and the first shape grows out of it.
- `orbField` keeps states, voice, strands, palette, looks. A shape replaces the circle under the strands (`OrbFigure`): outline 240 points, features (eyes, mouth, other lines) = the same six strands.
- User rule: parts grow out of the outline, detach, go back into it; any user shape too. Closed / tiny feature → bud and drop; open line along the outline → peels off; open line pointing away → sprouts; features both shapes have glide over. No closed line → longest line there and back, points paired so that the way from a circle is shortest (outline closes like a mouth); a ring that leaves into such a line has no neck. Eyes / mouth by position (mouth follows the voice, eyes blink).
- SVG: all basic elements, subpaths, nested `transform`, `<use>`; `defs` / `clipPath` / `mask` / hidden parts ignored. Nothing is put into the page as HTML.
- Dot looks: per cell nearest outline / feature point + signed distance → same formula as the circle.
- Turned around halfway: every point keeps place + speed; 60 pictures / s while a shape changes, 30 else.
- `palette: { dark, light }` per shape, `palette` prop wins.
- `move` = the shape's own small motion (heart beats, star turns in, triangle shakes once).

## StoryViewer

- `<StoryViewer stories>` draws all faces in a row; `children` = own layout with `StoryViewer.Trigger story="id"`; `[data-story-face]` in a trigger = the round part it opens from. `stories: { id, name, image, items: { src, alt, text, duration }[], isSeen }[]`, `renderItem(item: () => T, state)`, `onSeen(id)`, `onOpenChange(id | undefined)` (also when the next person comes). Since 2026-12-25 every region is a part (`Header` `Bars` `Who` `Caption` `Footer` `Controls` `Pause` `Close`, `Face` in a trigger), `renderPage` / `renderControls` for own layouts, `useStoryViewer()`, `openStory`, `labels`; order of people fixed at the opening, content live.
- Way out of the face 260 / 28, back 260 / 31, pull 90 px or 600 px / s. Whole page of a person (bars, name, caption) follows the finger aside; 22 % or 400 px / s = next one; the one that gives way moves 34 %.
- Tap right 70 % / left 30 % = next / back, finger down = stay, longer than 220 ms = look (labels off, no step). Keys: arrows, Space, Escape. Pause + close buttons always there (WCAG 2.2.2).
- Clock 4.2 s; waits for loading, finger, motion, hidden tab, pause. `<video>` gives its own length. Reduced motion: no self advance.
- From 640 px: 9:16 frame in the middle, dark behind it.
- Opens and closes as four nested boxes that slide against each other (`opening.ts`): transforms only, no animated `clip-path` (not smooth in Safari). Opacity rests at 0.999 on the way: Chromium leaves the corners black under an opaque clipped layer.

## Tour

- `steps: { target, title, text?, children? }[]` (words, markup or a function that gets the tour), `isOpen`, `step` (value / Signal / accessor), `onStepChange`, `onEnd("done" | "closed")`, `labels`, `isAdvancingOutside`. Inside of the note = parts (`Tour.Step` … `Tour.Close`) + `useTour()`; other props go to the note. One light with the shape of the target (size + corners, 16 px larger, that much soft edge; 170 / 24), note follows (210 / 25).
- Note = `role="dialog"`, focus stays on Next, back to who opened it. Close button in the note (a finger has no Escape). Arrows step, press beside the note = next.
- Target out of sight: page scrolls while the light flies to where the target will be. Missing / hidden target is left out, also of the dots. Follows scroll + resize at once.
- Dark theme: what is lit gets a little brighter, black on black would hide it.
- From step to step the old words are gone (100 ms) before the new ones can be read (from 90 ms).
- The note takes its new height on the spring of its way; buttons stay at its lower edge.

## ZoomTile

- Two fingers, ctrl + wheel / Safari trackpad gesture, double tap / double click, Enter. The content element itself goes to a layer above the page (no copy: canvas, video, chart state live on) and back.
- Point between the fingers stays between them; below 1 and above `maxScale` 4 it resists; let go → home (260 / 24), caught on the way it goes on from there. Double tap / key = stays big (240 / 26); Escape, press beside, scroll, pull returns.
- `children(isNear)` from 1.45 times. One finger scrolls the page.
- Two taps of a finger are counted from the pointer, not from `click` (iPhone loses the first of two quick ones).

## TicketStub

- `.Main` + `.Stub`; pull from either corner, far corner = hinge (13°, 118 px), a tick each hole; under 62 % and 900 px / s snaps back 420 / 17. Loose part lies on the window: no box clips it, page does not get longer.
- `onTear: () => Promise`: `waiting` / `used` / `failed` (stub returns, reason shown). Stamp lands after the promise, 200 ms after the tear at the earliest; spinner after 0.4 s. `isTorn` from the server = torn markup; set from outside = tears without `onTear`.
- 2026-12-26: parts also `.Stamp`, `.Spinner`; `useTicketStub()` = `{ state, tear, reset }`; `onStateChange(state, error)`; words in `labels` (`used`, `waiting`, `failed`).
- Stub is a button: Enter tears. A finger that rests 420 ms tears slowly (no pull needed, WCAG 2.5.7).

## Tests, checks

- cdk `libs/cdk/tests/<name>.browser.test.tsx` real pointer events; ui server + behaviour; ui-docs examples with `swipe` / keys on cold production pages at 390 / 320 px; film strips against the mock; Safari in the simulator.

## Status (2026-12-24)

- Both slices built: code, tests, ui + cdk docs pages, examples, CLAUDE.md files, registration.
- Looked at in Chromium (film strips next to the mock) and Safari in the simulator, light + dark.
- Not tested: a real phone, Firefox, a screen reader.
