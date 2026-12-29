# libs/ui/src/components/effort-slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/effort-slider`: how hard a model should think. Our `Slider` with named levels. Rivet-authored. Spec: `docs/design/specs/2026-12-26-ai-parts-design.md`.

## Files

| File         | What                                                           |
| ------------ | -------------------------------------------------------------- |
| `root.tsx`   | `EffortSlider`: props, the chosen level, the light. Start here |
| `levels.ts`  | `EffortLevel`, our six levels, the tone of a level             |
| `context.ts` | `useEffortSlider` and what the parts share                     |
| `words.tsx`  | Header, Label, Value, Badge, Hint                              |
| `track.tsx`  | Track and Thumb                                                |

## Markup

```
[effort-slider]               Slider; data-tone = tone of the level
  [effort-slider-header]      Label, Value (TextSwap), Badge (all of them in one place, data-current)
  slider track                fill, light > shine [data-effort-shine], stars [data-effort-star] data-filled
    thumb > [data-effort-thumb]
  Hint                        TextSwap
```

## Invariants

- The value of the Slider is the place of a level, the value of this one is its id. An id nobody knows is the first level.
- The light is `@rivetjs/cdk/effort-slider`, only for the tone `ultra`. It is attached at the first interaction; a page that starts on the level is quiet.
- The word of the last level is written in its light by CSS (`.effort-light-text`), so a trigger elsewhere can do the same.
- The number of levels is read once: stars and badges do not follow a longer list.
- `TextSwap` writes its own `data-slot`: find Value and Hint by class.

## Tests

- `libs/ui/tests/ai-parts.test.tsx`, `model-picker-parts.test.tsx`; pages: ui-docs examples `effort-slider-*`.
