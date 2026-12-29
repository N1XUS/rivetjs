# @rivetjs/cdk/text-transition
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Text that changes with motion: `swapText` (short texts), `rollNumber` (digits of a formatted number). DOM functions, no component. ui: `TextSwap`, `AnimatedNumber`, `CopyButton` label.

## Layout
- `index.tsx` - exports
- `stage.ts` - shared: the element keeps ONE text node with the final text from frame 1 (invisible via `-webkit-text-fill-color`), an `aria-hidden` `[data-text-stage]` layer draws the motion; `close()` removes the layer + restores the element's own inline styles; `changesAtOnce` (reduced motion, forced colours, hidden tab, no `animate`)
- `swap.ts` - WAAPI: presets `TEXT_ANIMATIONS`, letters / words / whole text, shared-prefix letters stand still, width animation, interruption reads computed states; `status` = old letters out first (`delay`, `leave`); texts that differ only in digits move only the digit, during a run it is written in place
- `shared.ts` - `sharedLetters` recipe, passed in by the app (`animation={sharedLetters}`): `swap.ts` knows only the `LetterSharing` hook and must never import this file (0 bytes when not chosen); `pairLetters` (pure: longest common run, then nearest), `wayOf` keyframes; paired units start at the seen middle of the old one (`placesOf`), the rest moves half as far
- `swapText` option `hasOwnWidth`: the element has a width of its own, so its width is neither read nor animated (a layout per frame less). Used by `../sensor-tile`
- `number.ts` - `isFalling(from, to)`: same words, first number that differs got smaller; `swapText` then comes from above
- `roll.ts` - digit wheels keyed by place value on `../effects/loop.ts` `spring`; one rAF loop for all numbers
- tests: `libs/cdk/tests/text-transition.browser.test.tsx` (Chromium); docs `apps/cdk-docs/content/foundations/text-transition.md`

## Rules / invariants (tuned with the user)
- Never `delay` in `animate`: `animateAfter` (`../gestures/wait.ts`) keeps the wait in the first keyframe, Safari starts no delayed animation while script is busy (`tests/animation-delay.test.ts`). `rollNumber` draws from script on purpose (it can turn back at any moment), so it stands still on a busy page
- `roll`: all rows of a column share timing, easing and path (old row → −100 %, new row 100 % → 0): never give them own delays
- `rollNumber`: a new value moves only `target`; stiffness `Math.max(64, 112 - i * 7)` from the right, top speed 0.65 rows per 60 Hz frame, gaps ≥ 10 rows folded
- `rollNumber` `motion: "step"`: straight to the next digit (stiffness 420, rows are texts, not digits of a wheel), `delay` / `stagger` ms from changed digit to changed digit, `align: "start"` for typed numbers. A digit that leaves keeps its place between its neighbours, so the currency sign stays in front
- One direction for a number (user rule 2026-12-25): it grows = every digit goes up, it shrinks = every digit goes down, also digits that come or leave, a digit that returns to what it was (44, 55, 64), a number inside words (`swapText`). Never per digit. Signed: −5 → −2 goes up; `"turn"` wheels below zero follow the size, they pass the digits between
- `rollNumber`, a text of several numbers ("1 h 59 min", "12/20"): each number has places of its own, counted from the last one (`DIVIDES`: a letter, `/` or `:` between digits), so the words between stand still
- `rollNumber` compares a `value` only with a value; without a known one it compares the two texts (a value in cents, a text in dollars)
- `swapText` `"roll"`: a new row joins after the last one in sight on its side; rows already out of sight there are hidden
- `sharedLetters`: opt-in; 460 ms; of two that pass, rightward over / leftward under by 0.19 em (3 px at 16, "don't fly out too much"); count-only changes, > 48 letters, RTL + joined scripts, reduced motion as for the others
- `keep` (default 1): fewer equal start letters are chance and move too; start letters at rest stay also when the change comes half way
- In a right-to-left element Latin text is split with `direction: ltr` of its own; what the browser reorders there moves whole (`RUNS_RIGHT`: "Done!", "640 Mbps" = "Mbps 640"). `rollNumber` keeps its columns and gives them flex `order` from the real text (`arrange`), read once per text shape
- Plain text at the end: no leftover spans or styles
- > 48 letters → words; several lines / RTL letters → whole text (`swap`), at once (`roll`)
- Element holds the text alone, no padding (its width is animated)

## Gotchas
- Restore own inline styles with `stage.restore(name)`, never `style.x = ""` (an app's inline `white-space` was lost)
- happy-dom has no layout: ui node tests see the final text only

## Commands
- `npx vitest run --project cdk-browser libs/cdk/tests/text-transition.browser.test.tsx`
- `rollNumber` `tint`: changed digits light up for 1.1 s (WAAPI colour); one tint at a time, another one ends the running lights. The stage stays until the lights are out, on a timer, no frames.
- `rollNumber` measures digit widths only when columns come or go: a price that ticks ten times a second costs no layout.
- Fonts whose digits differ in width (no `tabular-nums`): widths of 0–9 measured once per look (`measureDigits`, cleared when fonts load); each place and the element travel on a spring (`wide`). Costs a layout per frame, only in such fonts.
- Parts of a swap get the width they have inside the text (`advancesOf`): a box of its own knows no kerning, "AV" stood up to 1.5 px apart and jumped when the motion ended. Cut to 1/64 px from the start of the text, so nothing adds up.
