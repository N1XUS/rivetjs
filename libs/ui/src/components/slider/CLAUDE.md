# libs/ui/src/components/slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/slider`: one handle or several on a line, on `@rivetjs/cdk/slider`.

## Files

| File             | What                                                                       |
| ---------------- | -------------------------------------------------------------------------- |
| `slider.tsx`     | Root, Output, Track, Fill, Thumb, the parts that appear without `children` |
| `indicators.tsx` | Steps, Marks, Mark: dots and words beside the track                        |
| `shared.ts`      | classes of the parts, how far the fill goes                                |

## Markup

| Part         | Element                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| root         | cdk `Slider`, `data-slot=slider`                                                                              |
| Output       | cdk `SliderOutput`, `data-slot=slider-output`                                                                 |
| Track        | cdk `SliderTrack`, `data-slot=slider-track`, `data-fill-start` / `data-fill-end` when the fill touches an end |
| Fill         | cdk `SliderFill`, `data-slot=slider-fill`                                                                     |
| Thumb        | cdk `SliderThumb` around a hidden `input[type=range]`, `data-slot=slider-thumb`                               |
| Steps, Marks | one element for each value, with its place as a style and `data-filled`                                       |

## Invariants

- The parts have no context of their own: they read cdk `SliderStateContext`.
- `data-fill-*`, the fill and the dots of Steps follow the place of the handles, also between two steps. A mark is filled by the value.
- Output gives its function as the prop `children`: a function between the tags would arrive as JSX.
- Read once: how many handles the short form draws (length of a list in `value` or `defaultValue`), `isAnimated`, and range, step and direction in Steps and Marks.
- `isAnimated={false}` leaves out `sliderMotion` of the cdk. `showBubble` adds the number above the held handle.
- `label` counts only without `children`.
- Used by effort-slider, climate-dial and others: a change here changes them.

## Tests

- `libs/ui/tests/slider{,.server}.test.tsx`, `slider-touch.server.test.tsx`, types `slider.types.tsx`; Chromium `libs/ui/tests-components/slider.test.ts`; pages: ui-docs `slider-*`.
