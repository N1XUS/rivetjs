# libs/cdk/effort-slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/effort-slider`: what the last level of an effort slider does. Styled: `libs/ui/src/components/effort-slider`. Docs: `apps/cdk-docs/content/foundations/effort-slider.md`.

## Files

| File              | What                                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| `attach.ts`       | `attachEffortLight`: what happens when the level is reached or left. Start here |
| `dust.ts`         | dust falls while the level is chosen                                            |
| `sparks.ts`       | sparks leave the thumb, stars drop                                              |
| `greeting.ts`     | hop of the thumb, shine of the line, stars blink                                |
| `finger-speed.ts` | speed of the finger, the push of the sparks                                     |
| `layer.ts`        | an empty layer over the ground                                                  |
| `types.ts`        | options and controller                                                          |

## Markup

- `[data-effort-thumb]`; `[data-effort-star]`, one per level below the last, in their order; `[data-effort-shine]`. The first `svg` in thumb or star is the shape that flies.

## Invariants

- `attachEffortLight(root, { colors, dustColors? }) → { set(isOn, isQuiet?), destroy() }`. `isQuiet`: a page that starts on the level: colours, dust, no burst.
- Layers go into the nearest `[data-effort-ground]` (a panel), else the root: behind the content (`data-effort-layer="dust"`) and over it (`"sparks"`).
- On the way back `data-effort-back` stays on the root until the light is in the thumb: CSS turns colour transitions off for that time.

- Two bursts are at least 350 ms apart. With reduced motion nothing hops, shines or blinks.
- A speed older than 120 ms counts as none, so a key throws sparks without a push.

## Tests

- `libs/cdk/tests/sparks.browser.test.tsx`, `effort-light.browser.test.tsx`.
