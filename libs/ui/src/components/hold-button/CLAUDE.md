# libs/ui/src/components/hold-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/hold-button`: a button that has to be held, for things that cannot be taken back. Behaviour = `attachHoldButton` of `@rivetjs/cdk/hold-button`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                    | What                                             |
| ----------------------- | ------------------------------------------------ |
| `hold-button.tsx`       | `HoldButton`: button, labels, events. Start here |
| `time.tsx`              | the fill or the ring                             |
| `controller-options.ts` | live props → options of the cdk                  |
| `labels.ts`             | our English words, and what is announced         |

## Markup

```
button[data-hold-button]            data-state, data-active by the cdk
  span[data-hold-labels]            all labels in one grid cell
    label, hint, done
  span[data-hold-fill]              or two span[data-hold-ring] with variant="ring"
span[role=status]
```

## Invariants

- All labels lie in one grid cell: the button keeps its width when they change.
- The copy of the labels on the fill is made by the cdk. Content given as JSX exists once and cannot be drawn in two places.
- No `onClick`: a click comes from a short press too.
- The app cannot stop `keyup`: the key is up.

## Tests

- `libs/ui/tests/hold-button{,.server}.test.tsx`; cdk `libs/cdk/tests/hold-button*.browser.test.tsx`; ui-docs examples `hold-button-*`.
