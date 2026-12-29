# libs/cdk/hold-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/hold-button`: `attachHoldButton(button, options)` → `{ state, key, click, reset, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/hold-button`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File             | What                                                      |
| ---------------- | --------------------------------------------------------- |
| `types.ts`       | states, options, controller                               |
| `attach.ts`      | the states: hold, let go, hint, answer, reset. Start here |
| `fill.ts`        | fill or ring, and how far the button is pressed in        |
| `labels-copy.ts` | the labels a second time, on the fill                     |

## Markup

```
button[data-hold-button]        gets data-state="holding|hint|busy|done" (absent = idle), data-active while something moves
  [data-hold-labels]            what the button says
  [data-hold-fill]              comes in from the side
    [data-hold-fill-content]    stands still, gets a copy of the labels
  [data-hold-ring=first] > *    or a ring, in place of the fill: an arc behind a still window over one half
  [data-hold-ring=second] > *
```

- `will-change` belongs to `data-active`.
- Resting CSS: fill out by `calc(100% + 1px)` (fractional button widths show a sliver otherwise), its content the same way back, arcs at `rotate(-180deg)`, their windows (`data-hold-ring`) at `opacity: 0`: the controller shows a half when its time begins, so arcs may overlap by a degree or two and close without a seam.

## Invariants

- The run is one linear WAAPI animation; letting go = `springValue` 180/24 from the value it had. A new press goes on from there.
- The labels on the fill are a clone made at the press and removed at rest: JSX content is one set of nodes and cannot be rendered twice (the icon left the button on resumed pages). Labels that change meanwhile are cloned again (`MutationObserver`, only while there is a copy).
- With reduced motion the fill still runs: it is the only sign of how long to hold. Release jumps.
- Hint after a press shorter than 35 % of the time and after a click no pointer made. Longer = a change of mind, nothing is said.
- `turn` in `attach.ts` counts the questions: the answer to an earlier hold ends nothing.
- 24 px around the button still count as on it.
- Space and Enter: `keydown` starts, `keyup` / blur lets go; both are prevented, so there is no click.

## Tests

- `../tests/hold-button.browser.test.tsx`, `../tests/hold-button-interrupted.browser.test.tsx`; ui `libs/ui/tests/hold-button{,.server}.test.tsx`; cold first hold on a production page: ui-docs examples `hold-button-*`.
