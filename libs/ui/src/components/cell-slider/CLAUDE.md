# libs/ui/src/components/cell-slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/cell-slider`: a slider that is a whole cell of a list, or a tile. Spec: `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

| File              | What                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `cell-slider.tsx` | Root, the parts that appear without `children`, the value of a slow device |
| `parts.tsx`       | Label, Icon, Output, Track, Fill, Thumb                                    |
| `grab.tsx`        | the track of `tap="toggle"`: finger and keys                               |
| `toggle.ts`       | off and back on, the value to come back to, whole steps                    |
| `context.ts`      | what root and parts share, classes, the two places of a cell               |

## Markup

| Part   | Element                                                                                              |
| ------ | ---------------------------------------------------------------------------------------------------- |
| root   | cdk `Slider`, `data-slot=cell-slider`, `data-tap=toggle`, `data-face` (`ok`, `asked`, `unanswered`)  |
| Track  | cdk `SliderTrack`, with `tap="toggle"` a `div`; `data-slot=cell-slider-track`                        |
| Fill   | cdk `SliderFill`; with a toggle or a device `span[data-slot=cell-slider-levels]` with fills and pill |
| Thumb  | cdk `SliderThumb`, `data-slot=cell-slider-thumb`                                                     |
| Label  | cdk `Label`, `data-slot=cell-slider-label`                                                           |
| Icon   | `span[aria-hidden][data-slot=cell-slider-icon]`, `data-off` while the cell is empty                  |
| Output | cdk `SliderOutput`, `data-slot=cell-slider-output`                                                   |

## Invariants

- The track lies over the whole cell and says so in its `style`: the cdk track writes `position: relative` there.
- Label, Icon and Output let presses through to the track.
- `--cell-slider-level` = where the pill stands, `--cell-slider-true` = up to where the cell is full. One place, unless an answer is awaited.
- With a toggle or a device the fill is a clipped layer as wide as the cell: a gradient stays where it is, and the pill never goes over the edge.
- `asked` or `isUnanswered` among the props makes it a cell with a device, also with the value `undefined`. It writes only to a Signal of the app.
- Without `tap`, `asked` and `isUnanswered` there is no `cell` in the context, and the parts are those of the cdk.
- A value below 5 % is not kept as the one to come back to. A drag that ends below 4 % turns the cell off.
- Used by `LightTile` and the brightness of `LightPad`.

## Tests

- `libs/ui/tests/cell-slider{,.server}.test.tsx`, `home-*.test.tsx`, `light-pad-parts*.test.tsx`; pages: ui-docs `cell-slider-*`.
