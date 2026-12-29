# libs/ui/src/components/ruler-slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/ruler-slider`: a ruler to flick under a needle, with a number geared to it. Behaviour = `attachRulerSlider` of `@rivetjs/cdk/ruler-slider`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                    | What                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `ruler-slider.tsx`      | `RulerSlider`: who holds the value. Start here                    |
| `scale.tsx`             | Scale: ruler, needle, native slider                               |
| `tape.tsx`              | marks, labels and places of the app; what the first picture shows |
| `value.tsx`             | Value, Number, Unit                                               |
| `formats.ts`            | how values are written, by the app or by the language             |
| `controller-options.ts` | live props → options of the cdk                                   |
| `context.ts`            | what the root shares, `useRulerSlider`                            |

## Markup

```
div[data-ruler-slider]              data-disabled
  Value        div[data-ruler-value]
    Number     span[data-ruler-number]
    Unit       span
  Scale        div[data-ruler-scale]
    div > div[data-ruler-tape]      marks of the app, two strips, labels
    div                             the needle
    input[type=range][data-ruler-input]
```

## Invariants

- The slider is a native range input over the ruler: name, keys, forms and screen readers come from the browser.
- The server draws 40 marks to each side of the value (`firstPicture`). From then on the controller writes tape, number and input: they are read `untrack`ed.
- Marks are two gradients: a long ruler costs as much as a short one, only labels are elements.
- Another range, unit or language: `drawn()` changes → `refresh()`.
- After `onChangeEnd` the ruler goes to the value the app holds: it may have refused the new one.

## Tests

- `libs/ui/tests/ruler-slider{,.server}.test.tsx`; cdk `libs/cdk/tests/ruler-slider*.browser.test.tsx`; ui-docs examples `ruler-slider-*`.
