# @rivetjs/cdk/selection-mark
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

The mark under the chosen tab / item glides to the next one; a word is dark exactly where the mark covers it. Rivet-authored. Spec: `docs/design/specs/2026-12-24-tabs-pages-design.md`.

## Entry points
- `@rivetjs/cdk/selection-mark` -> `index.ts`: `attachGroupMotion` / `attachToggleMotion` (`motion` of `ToggleButtonGroup`), `selectionMark`, `selectionPatches`, `pageSlide` (ui `Pagination`), `attachPull`; types
- `@rivetjs/cdk/tabs/motion` uses the same mark (`../tabs/motion.ts`)

## Layout
- `mark.ts` - `selectionMark({ list, items, indicator, axis? })`: `note()` before the choice changes, `go()` after; `hold(other)` / `share(value)` for a finger on the content, `put(from, to)` for a finger on the mark; `end()` lands
- `patches.ts` - `selectionPatches({ list, items, axis })`: chosen buttons that paint themselves, several at once: neighbours = one shape that grows, meets, parts; `note()` / `go()` / `end()`
- `pages.ts` - `pageSlide({ list, chosen, gap? })`: a row of page numbers; `note()` before the page changes, `go(direction)` after. An item is known by its element (keyed list); what leaves is a copy in the layer
- `places.ts` - `placesAlong` (boxes in px of the list, whole screen px, a pressed button at its size at rest), `watchList` (lands when items come, go, change size), `CHOSEN`
- `window.ts` - `movingWindow`: two layers with hidden overflow + the sheet inside, a frame drawn from both ends, transforms only
- `look.ts` - `lookOf` (paint of a flat box, `undefined` = more than that; for a button without its focus ring and press scale), `cornersOf`, `pressOf`, `scaleOf` (zoom, scaled parents), `isClear`
- `lend.ts` - `loan()`: inline styles lent to app elements, given back
- `pull.ts` - `attachPull`, `isCut`
- `group.ts` - ToggleButtonGroup: `attachGroupMotion` (indicator, pull), `attachToggleMotion` (one choice = `selectionMark` with `indicator: null`, else `selectionPatches`); `seam.ts` / `types.ts` = all that the component itself imports
- tests: `../tests/selection-mark.browser.test.tsx`, `../tests/toggle-motion.browser.test.tsx` (24 looks × 11 ways), `../tests/page-slide.browser.test.tsx` (17 looks × 8 ways), `../tests/tabs-motion.browser.test.tsx`, `../tests/tabs-styles.browser.test.tsx` (25 looks of an app), `libs/ui/tests-components/selection-indicator.test.ts`

## Rules / invariants
- At rest and in server output: the real indicator inside the chosen item, no copy, no inline style, no frame
- Copies (`[data-selection-mark]`, last in the list, `inert`): no id, role, key, name, test id. They keep `class` + `data-slot`, or an app's styling would be missing in flight
- The indicator must have `transition: none` in CSS: `SharedElement` moves one with a transition itself
- `note()` has to run while the DOM still shows the old choice: an effect made before the items (`startGroupMotion`)
- Styles are the app's: no size, font, padding, corner or colour in the script; read them when something moves. New style that matters: a row in `tabs-styles.browser.test.tsx`
- Flat mark (colour, one solid frame, corners) = window with copies; anything else (gradient, shadow, filter, a see-through mark over a picture) = the real indicator moves (`itself`), under the words
- Places inside the list are in its own px (`intoList`), marks are put on whole screen px (`snapOf`); distances from the screen or a finger are divided by `scaleOf`
- The flying mark ends inside the list (`clientWidth`): one px more and a scroller around it (ScrollShadow of the ui Tabs) shows its arrow in flight
- A growing item is cut and its children are pushed back; `translate` does nothing on an inline child, so that is an `inline-block` in flight. An item with bare text beside other children is not cut
- Copies keep `data-selected` / `aria-selected`, which an app's styles may ask for; only items the mark really passes are copied
- `patches.ts`: transitions of the buttons are silenced before anything is measured (a colour that has begun to fade is read halfway); colour of the words keeps its own
- `pages.ts`: a place at rest = box minus the transform it has now; in flight `note()` measures nothing; a number that has just come has its transition silenced too
- `indicator: null` never moves "the real one": that is the button itself
- Spring: pace 24 (`patches.ts` 26), front edge starts with `distance * 24 * 0.45`

## Commands
- `npx vitest run --project cdk-browser --maxWorkers=1 libs/cdk/tests/selection-mark.browser.test.tsx`

## Gotchas
- Playwright's `deviceScaleFactor` snaps boxes to CSS px, a real screen to device px: compare pictures with `--force-device-scale-factor`
- `:last-child` rules of an app's list match the overlay during a flight
- `document.getAnimations()` leaves out animations that stand still (same first and last keyframe): keep the references in a test
- Tests: hold animations with `playbackRate = 0`, not `pause()`, where a panel leaves (`createExitAnimation` keeps it only while one is `running`); a paused one put past its end is gone from `document.getAnimations()`. Presses and pulls through CDP: synthetic events miss the pointer capture
- `ToggleButton` has no key in the DOM: pulling chooses with `item.click()`

## See also
- [../tabs/CLAUDE.md](../tabs/CLAUDE.md), [../toggle-button-group/CLAUDE.md](../toggle-button-group/CLAUDE.md), [../selection-indicator/CLAUDE.md](../selection-indicator/CLAUDE.md), [../gestures/CLAUDE.md](../gestures/CLAUDE.md)
