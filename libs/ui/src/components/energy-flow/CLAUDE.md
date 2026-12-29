# libs/ui/src/components/energy-flow

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/energy-flow`: where the power of a home goes, at any moment of a day. Behaviour and drawing = `@rivetjs/cdk/energy-flow`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                        | What                                                         |
| --------------------------- | ------------------------------------------------------------ |
| `root.tsx`, `root-props.ts` | `EnergyFlow`: puts everything together. Start here           |
| `range.ts`                  | the day shown, its hours, width of the longest time          |
| `words.ts`, `labels.ts`     | what is said about a moment; our English words               |
| `behavior.ts`               | the cdk on the root, attached with the first touch or change |
| `context.ts`                | what the root shares, `useEnergyFlow`                        |
| `picture.tsx`, `place.tsx`  | Picture; Place, PlaceIcon, PlaceValue, PlaceName             |
| `head.tsx`                  | Head, Time, Text, NowButton                                  |
| `day.tsx`                   | Day, Hours                                                   |

## Markup

```
EnergyFlow       div[data-energy-flow]    data-away (first value only)
  Picture        div > svg > g[data-energy-stream] > path, path
    Place        div[data-energy-place]   data-idle (first value only)
      PlaceIcon, PlaceValue [data-energy-value], PlaceName > [data-energy-store]
  Head           div
    Time         [data-energy-time]
    Text         [data-energy-text]
    NowButton    button[data-energy-now]
  Day            div[data-energy-day]
    svg          past, future
    dot          [data-energy-dot]
    input        type=range [data-energy-input]
  Hours
```

## Invariants

- Words are drawn once here, then the cdk writes them: only into `data-energy-value`, `-store`, `-time`, `-text`. These stand on our own text, never on content of an app, which reads the state.
- Server draws the whole picture; the first drift of the dots is CSS. No script before the first touch.
- `update`: `look` before `refresh`. New data is painted at once, and what `onScrub` says then is not what `at` still holds.
- Hours and curves read `from()` / `to()`, not `range()`: they are not made again each time only `now` moves on.

## Tests

- `libs/ui/tests/devices-set*.test.tsx`; cdk `libs/cdk/tests/energy-flow*.test.ts*`; ui-docs examples `energy-flow-*`.
