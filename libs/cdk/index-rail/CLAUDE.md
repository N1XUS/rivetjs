# libs/cdk/index-rail

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/index-rail`: `attachIndexRail(rail, options)` → `{ go, key, press, cancel, destroy }`; `watchSections(document, onChange, target?)` (`watch.ts`) → `{ reach, refresh, destroy }`: which section is read. Base = `../gestures`. ui = `@rivetjs/ui/index-rail`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-index-rail]` as high as its letters > `[data-index-letter=<section>]` (buttons, equal shares of the height) > `[data-index-dot]`, `[data-index-label]`.
- `[data-index-section=<section>]` in the target (or in the page). Mark the whole section, not a sticky heading: a stuck heading reports the wrong place.
- State: `data-open` on the rail; `data-active` only while a thumb or a spring moves the letters (`will-change` hangs on it); `data-shown="true|false|none"` (letter, dot, neither) on every letter from 35 % open on, absent at rest.

## Invariants

- Rest = CSS only. Which letters are dots depends on the height; the ui stylesheet computes it (`tan(atan2(<height>, 26px))`). The height goes through a registered `<length>` property first: Safari reads `100cqh` inside `atan2()` as 0. Nothing here runs for it.
- The press acts at once (`attachHold` with delay 0): no tap to wait for.
- Positions of rail and sections are read when the thumb lands, not on moves. On release the last section is measured again: sections drawn on the way may have grown.
- `lens()` keeps both ends and the point under the thumb in place. `around()` picks letters ≥ 15 px apart from the active one outwards; the ends always stay.
- Drawn per frame, not as keyframes: it depends on the opening and on the thumb.
- One tab stop (`rove`). Arrows move and scroll, `go()` moves the focus into the section. Keyboard focus opens the lens, leaving closes it.
- `scroll-padding-top` of the target is respected.
- `watchSections`: last section whose top is above the edge (+ `scroll-padding-top`, 1 px), one read per frame of scrolling. At the end of the list the section named by `reach()` stays: it may never get to the top. Independent of the rail; ui starts it only for `current` = Signal or `onCurrentChange`.

## Tests

- `../tests/index-rail.browser.test.tsx`; ui `libs/ui/tests/index-rail{,.server}.test.tsx`; real touch: ui-docs examples `index-rail-*`.
