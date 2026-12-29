# libs/ui/src/components/radial-dial

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radial-dial`: a round dial that turns like a knob, its number in the middle. Behaviour = `@rivetjs/cdk/radial-dial`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File                        | What                                                         |
| --------------------------- | ------------------------------------------------------------ |
| `root.tsx`, `root-props.ts` | `RadialDial`: puts everything together. Start here           |
| `dial-scale.ts`             | range, marks and formats out of the props                    |
| `behavior.ts`               | the cdk on the dial, attached with the first touch or change |
| `ring.tsx`                  | marks, knob, readout                                         |
| `value.tsx`                 | the number, digit by digit, and its unit                     |
| `context.ts`                | what the root shares, `useRadialDial`                        |

## Markup

```
RadialDial      div[data-radial-dial]
  div           [data-dial-wheel]     what the finger turns
    marks       [data-dial-mark]      one element each: --near, --lit
    knob        [data-dial-knob]
    readout     [data-dial-readout] > Value [data-dial-number]
  input         type=range [data-dial-input], over the dial
```

## Invariants

- Slider = native range input: name, keys, forms and screen readers come from the browser. Always left to right: clockwise is more on every page.
- Server draws the dial at rest. Every mark is an element, so a theme or a color change needs no script.
- After the first picture the cdk writes marks, knob and digits; ui must not bind them again.
- `../climate-dial` builds on `root.tsx` and `value.tsx`.

## Tests

- `libs/ui/tests/radial-dial.server.test.tsx`, `libs/cdk/tests/radial-dial.browser.test.tsx`; ui-docs examples `radial-dial-*`.
