# libs/ui/src/components/progress-circle

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/progress-circle`: a ring that shows how far some work has come, on cdk `ProgressBar`.

## Markup

| Part                    | Element                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| root                    | `div[role=progressbar][data-slot=progress-circle]`, `data-complete`, `data-failed`, `data-moving` (cdk) |
| Track                   | `svg`, `viewBox="0 0 36 36"`, turns while the end is unknown                                            |
| TrackCircle, FillCircle | `circle`; the value is the `stroke-dashoffset` of FillCircle                                            |
| Check                   | `path` in the Track, `data-slot=progress-circle-check`                                                  |
| Output                  | `span` beside the Track, `data-slot=progress-circle-output`                                             |

## Invariants

- `data-complete` says that the value is the largest one, `data-moving` that the arc is not there yet. CSS draws Check and hides Output when the first is set and the second is not.
- `isFailed` wins over `isIndeterminate` and `color`: the arc stays where it is, in red, and Check is never drawn.
- `progressMotion` of cdk moves arc and number on one clock and finds them by `data-slot`: a part with another `data-slot` stands still.

## Tests

- `libs/ui/tests/progress-circle{,.server}.test.tsx`.
