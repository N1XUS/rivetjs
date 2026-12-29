# MorphButton (2026-12-24)

- Replaces the scenes-based version of 2026-12-23. Approved mock + change table: `.artifacts/ui-components/morph/` (local).
- User: "Since check and loader are correct geometry, morph should also be geometrical. So, circle moves, then it starts to draw the checkmark"; "Now looks nice"; words of any language; shared letters as an optional effect.
- cdk `@rivetjs/cdk/morph-button` (`attachMorphButton`, `attachLoaderLine`), ui `MorphButton`. LivePill stays on `cdk/scenes`.

## Looks

- `bar`: thumbnail or progress given. Photo (if any), word, percent (if known), bar. Closes to a circle, green disc from the middle, tick; in the card the disc is a badge on the photo.
- `word`: neither. Word changes, loader line runs into the check.
- Mixed: thumbnail without progress = `bar`, the bar travels, no percent; progress without thumbnail = `bar`, words start at the edge, no badge. Look is fixed at the first render. Icon + `word`: the loader takes the icon's place, the word does not move.

## Statuses

- `idle` → `pending` → `done` → `card` (or `idle`), `failed` from a rejected promise. Any order, any moment, from place and speed.
- `failed`: red, `labels.failed`, two short nudges, reason under or beside the button; a press starts again.
- Times: mock numbers; literals live in `libs/cdk/morph-button/attach.ts`. Tick 450 ms after the answer (`bar`), card 950 ms later; `word` back to idle 1700 ms after the line left its circle.
- Unknown progress: the piece enters at the start of the bar with every wait (its animation runs in `pending` only). Answer: it grows to the whole bar from where it is seen; failure: it stops there; a number arrives: it goes to that share. 170 ms. Its place is read before the new status is set.
- Waits stand in the first keyframe (Safari starts nothing with `delay` while script runs); the loader is hidden while it waits.
- After a failure the button is pressed again by the same way: pending → done, input kept, focus stays (checked by mouse and finger, 390 and 1280 px, 2026-12-25).

## Words

- All sizes from content, measured at the start of each change.
- ≥ 3 equal graphemes at the start stay; else letters hand over (old 120 ms each, new from 25 ms), a narrower shape waits 90 ms.
- `textAnimation` takes any TextSwap preset or recipe. `sharedLetters` (imported from `cdk/text-transition`, 0 bytes when not chosen) = equal letters travel (`shared.ts`): longest run in order first, then nearest; 460 ms; two that pass step 0.19 em aside; the rest moves half as far.
- Card: words beside the photo, an action that does not fit gets its own row (flex wrap).

## Card

- Button = cdk Button (press). iPhone simulator, two taps on two buttons 10 ms apart: native `click` lost the first in 3 of 3, cdk press in 0 of 3.
- Pull up or down 1:1, smaller towards the button, > 45 % of 150 px or > 500 px/s closes, speed goes on. Escape and `MorphButton.Close` do the same.
