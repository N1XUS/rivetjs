# cdk/layered-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/layered-card`: `attachLayeredCard(root, options) → controller`: a card that scrolls over a layer that stays. Behaviour only; look = `@rivetjs/ui/layered-card`. Spec: `docs/design/specs/2026-12-23-touch-components-design.md` "LayeredCard".

## Files

| File                          | What                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `types.ts`                    | positions, options, controller                                                               |
| `attach.ts`                   | puts it together: order of the parts, Escape, resize, first position, controller             |
| `parts.ts`                    | finds the parts, `measure()` = how far the card can go                                       |
| `card-place.ts`               | the one number: `now`, `put`, `putCard`, `fly`, `stop`; writes card, ring and the CSS shares |
| `positions.ts`                | rest / full / back: `ask`, `go`, `arrive`                                                    |
| `reach.ts`                    | `inert` and focus while the card is away                                                     |
| `fingers.ts`                  | drag of ours, and the pull that goes on from a scroll                                        |
| `wheel.ts`                    | wheel: pull, and the way back up from behind                                                 |
| `scroll-arrival.ts`           | the browser's scroll: reports, swings when momentum hits the top                             |
| `let-go.ts`                   | where a card goes that was let go                                                            |
| `refresh.ts`                  | the mark, loading, the ring                                                                  |
| `pull-way.ts`, `scrollers.ts` | way of the finger → way of the card; lists between pointer and view                          |

## Markup

| Attribute                                     | On                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `data-layered-card`                           | the root, as high as you like. `data-away="fold"`: the title stays in sight                  |
| `data-layer-view`                             | scrolls                                                                                      |
| › `data-layer-back`                           | sticky, as high as the view; gets `--layered-card-pull`, `--layered-card-reveal`             |
| › `data-layer-card`                           | after it, pulled up by the part that shows at rest                                           |
| › › `data-layer-title` › `data-layer-trigger` | sticky row › the button that opens and closes                                                |
| › › `data-layer-ring`                         | above the edge of the card, optional; gets `--layered-card-pull`                             |
| `data-layer-bar`                              | over the top edge when the card is full, optional                                            |
| `data-layer-close`                            | brings the card back, optional, anywhere inside; the first outside of the bar gets the focus |
| written on the root                           | `data-position`, `data-front`, `data-full`, `data-moving`, `data-armed`, `data-refreshing`   |

## Invariants

- One number = where card is: > 0 scroll position, < 0 card moved down (`offset`). `place.now()` reads it, `fly(to, velocity)` springs it, `letGo(motion, velocity)` decides after finger / wheel.
- Two springs, one active: `slide` (≤ 0 both ends: card transform only, keyframes off main thread), `glide` (crosses into scroll: `scrollTop` per frame).
- `full` = card top − bar height; `away` = travel when layer in front (`leave` + shadow, `fold` − title height). Measured by ResizeObserver on view.
- Position changes: `ask()` = person (may be refused), `settle()` = write only, `go()` = write + move. Scroll only reports.
- `inert` on card children while away (`fold`: title stays reachable); only what it set itself is taken off again (`hushed`). Focus → first `[data-layer-close]` outside the bar, or back layer; then `[data-layer-trigger]`.
- `[data-layer-trigger]` = only button that gets `aria-expanded`; looked up at use (app may render the title again). Other buttons in the title stay untouched.
- Transform removed at rest (`position: fixed` inside card must work). `data-moving` = finger or spring; ui snap + `will-change` key on it.
- A finger that scrolled the card up and comes back past the top in one swipe pulls it down: `gestures/pull-on.ts` (shared with `pull-to-refresh`). It moves the card with `putCard` (`slide`) only: a write to `scrollTop` ends a scroll of iOS.
- Wheel: `attachWheelPull` (cdk gestures) for the pull, own handler while layer in front.
- Reduced motion: `--layered-card-pull` stays off back layer, `reveal` jumps.
- Tests: `libs/cdk/tests/layered-card.browser.test.tsx` (≈ 15 s; `settled()` waits for `data-moving` to go).
- A place the scroll reaches is a fact: `arrive()` settles first, then tells `onPositionChange` (the app may answer with `go`, which must not start a flight). What a person asks for goes through `ask()`.
- Loading moves the card only when it is low; its end never moves a layer in front.
- In front, a turn of the wheel belongs to a list in the layer that can still scroll (decided when the turn begins); on the way back the rest of the momentum is swallowed.
