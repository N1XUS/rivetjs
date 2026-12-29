# libs/ui/src/components/checkbox

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/checkbox`: a box to tick, on `@rivetjs/cdk/checkbox`.

## Files

| File             | What                                                          |
| ---------------- | ------------------------------------------------------------- |
| `checkbox.tsx`   | all parts, and their plain HTML                               |
| `check-mark.tsx` | the drawing of the mark, also for data-grid and button groups |

## Markup

| Part      | Element                                                                                 |
| --------- | --------------------------------------------------------------------------------------- |
| root      | cdk `CheckboxField`, `data-slot=checkbox`                                               |
| Content   | cdk `CheckboxButton`, a `label` around the hidden `input`, `data-slot=checkbox-content` |
| Control   | `span[data-slot=checkbox-control]`                                                      |
| Indicator | `span[aria-hidden][data-slot=checkbox-indicator]` around `svg.check-mark[data-mark]`    |

## Invariants

- Plain HTML: at places the build proved (`$native`, `libs/compiler/facts-native.ts`) root and Content are a `div[data-native]` and a `label[data-nc]`, the browser keeps the state, and the page needs no script. All parts and the line `// @rivet-native` stay in `checkbox.tsx`.
- Not plain: `isIndeterminate`, `description`, a live prop, a function, a group, a field or a form with errors around it.
- The mark is one drawing for ticked, partly ticked and empty, so that it can bend. Partly ticked wins.
- A `Label` inside of Content is drawn as a `span`: Content is the `label` already. `Description` and `FieldError` stand beside Content.
- The look is its own `variant`, else that of the group.
- `label` and `description` count only without `children`.

## Tests

- `libs/ui/tests/toggles{,.server}.test.tsx`, types `toggles.types.tsx`; Chromium `libs/ui/tests-components/toggles.test.ts`; pages: ui-docs `checkbox-*`.
