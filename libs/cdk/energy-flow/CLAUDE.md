# libs/cdk/energy-flow

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/energy-flow`: where the power of a home goes. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/energy-flow`.

## Files

| File         | What                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`   | words, view, options, controller                                                                                             |
| `attach.ts`  | `attachEnergyFlow` → `{ press, cancel, input, goNow, look, refresh, destroy }`: finger, keys, now. Start here                |
| `view.ts`    | what is painted at a moment; old data into new; `onView`, `onScrub`                                                          |
| `paint.ts`   | streams and words into the elements                                                                                          |
| `hours.ts`   | the day in hours, steps of the slider, near now = now                                                                        |
| `drift.ts`   | the dots                                                                                                                     |
| `parts.ts`   | finds the parts by attribute                                                                                                 |
| `moments.ts` | pure: `energyAt`, `energyMix`, `energyPlaces`                                                                                |
| `flows.ts`   | pure: `energyFlows` (sun → home → battery → grid; battery before grid; car through the home), `energyGrid`, `ENERGY_STREAMS` |
| `layout.ts`  | pure: `energyLayout` (326 px wide box, one scale per day, widest 27 px)                                                      |
| `ribbons.ts` | pure: `energyRibbons` (path + width + dots; 0 = none, min 2)                                                                 |
| `day.ts`     | pure: `energyDay` (area + line between two moments), `energyDotPlace` (server writes the same)                               |

## Markup

```
[data-energy-flow]             gets data-away, data-dragging
  [data-energy-stream=<name>] > path, path   the stream and the dots in it
  [data-energy-place=<name>]   gets data-idle while nothing goes through it
    [data-energy-value]
    [data-energy-store]        in the place of the battery: how full it is
  [data-energy-time], [data-energy-text]
  [data-energy-day]            from its left edge to its right one, in every language
    [data-energy-dot]          as large as the day, in something that cuts it; what is seen of it stands in its first corner
    [data-energy-input]        a step of half an hour: keys and assistive technology
```

## Invariants

- Text boxes = fixed, `contain: size layout`, no flex / grid items (else every frame lays out the page); a stream without power = `visibility` on the path, no attribute selector.
- SVG on both sides, no canvas. A frame writes at most 8 × (2 `d` + 2 widths), 5 texts, one transform; nothing is measured except the width when a drag starts.
- Drag 1:1 from where it was grabbed; release 120 / 22 to value + 0.16 s × speed, within 0.35 h of now = now; tap 170 / 26; Now 90 / 19; keys 320 / 36, half hours.
- The slider is told only where the time goes (`mark`), never on the way or on attach: the key that wakes a cold page has already moved it, and the next key counts from the goal.
- Drift = browser animation of `stroke-dashoffset`, 34 px / s, 4.5 s steady + 1.8 s to rest at a multiple of the gap (16): the picture at rest is the server's. First drift = CSS in ui. No script loop.
- New data: from the picture painted last to the new one, 320 / 36. Now moves along unless somebody looks elsewhere.
- Parts are looked up again at `refresh`, `look`, a press and a key (an app draws others, a car comes later); a missing one is skipped. Text goes only into `[data-energy-value|store|time|text]`: ui puts them on its own pieces, never around content of an app, which gets `onView`.
- `look(at)` does nothing for what `onScrub` said last: an app that holds `at` in a signal sends every step back. Its ui calls `look` before `refresh` (a refresh paints and says something new at once). The first paint tells nobody.

## Tests

- `../tests/energy-flow.test.ts`, `../tests/energy-flow.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
