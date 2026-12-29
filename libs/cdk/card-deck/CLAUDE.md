# libs/cdk/card-deck

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/card-deck`: `attachCardDeck(deck, options)` → `{ swipe, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/card-deck`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

A pile of cards that are thrown left or right, one after another, and come back the way they left. Behaviour only; the ui adds the pile, the buttons and the look.

## Files

| File                    | What                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `types.ts`, `index.tsx` | directions, options, controller; exports only                     |
| `attach.ts`             | the drag, `swipe`, when a throw counts                            |
| `flyers.ts`             | springs of a card: pose, marks, `onProgress`, back into its place |
| `throws.ts`             | out of the pile, focus of the next card, cards the page has again |

## Markup

- `[data-card-deck]` > … `[data-deck-card][data-key]` > `[data-deck-face]` with `[data-deck-mark=left|right]`. Host owns `[data-deck-card]` (place in the pile, CSS), the module owns `[data-deck-face]` (`transform`, `translate`, `opacity`).
- Host → module: `data-top`, `data-gone="left|right"`. Module → host: `onSwipe` (now set `data-gone`), `onLeft` (now unmount), `data-swiping` on the face while it is held or flies.

- No `[data-deck-face]` → first child of the card. `--card-deck-progress` (−1…1) on `[data-deck-card]` only with `onProgress` (script on every frame of a flight).

## Invariants

- Goes when |x + vx · 0.18| > 120. Leaves with the speed of the hand, spring 90 / 18, fades over the last third.
- Undo has no method: a thrown card without `data-gone` (same element or a new one with its key) comes back; a `MutationObserver` sees it. Works for writes from outside too.
- Face and marks are asked for before every movement (`flyers.of`): the app may render them again, springs and place go on.
- Cards must not move in the DOM while they fly: keep them in data order, stack by `z-index`.
- `x` and `y` are two springs on one face (`transform` / `translate`). Turn side (`grip`) changes only at rest.
- `left` / `right` are physical, no RTL mirroring.
- `min-height` on the deck from the first throw: the empty state does not collapse the page.

## Tests

- `../tests/card-deck.browser.test.tsx`; ui `libs/ui/tests/card-deck{,.server}.test.tsx` (own layout, hook, changed items); cold first throw on a production page: ui-docs examples `card-deck-*`.
