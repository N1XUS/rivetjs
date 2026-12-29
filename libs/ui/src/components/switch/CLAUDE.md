# libs/ui/src/components/switch

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/switch`: turns something on or off, on `@rivetjs/cdk/switch`.

## Files

| File             | What                                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| `switch.tsx`     | all parts, and their plain HTML                                          |
| `context.ts`     | what root and parts share, classes                                       |
| `switch-drag.ts` | loads the code that lets the thumb follow the finger, at the first press |

## Markup

| Part    | Element                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------ |
| root    | cdk `SwitchField`, `data-slot=switch`, `data-pending`                                            |
| Content | cdk `SwitchButton`, a `label` around the hidden `input[role=switch]`, `data-slot=switch-content` |
| Control | `span[data-slot=switch-control]`, `data-switch-track`                                            |
| Thumb   | `span[data-slot=switch-thumb]`, `data-switch-thumb`                                              |
| Icon    | `span[data-slot=switch-icon]`, `data-when` for one state only                                    |

## Invariants

- Plain HTML: at places the build proved (`$native`, `libs/compiler/facts-native.ts`) root and Content are a `div[data-native]` and a `label[data-nc]`, the browser keeps the state, and the page needs no script. All parts and the line `// @rivet-native` stay in `switch.tsx`. The thumb cannot be pulled there.
- Not plain: `description`, `isPending`, a live prop, a function, an `aria-*` other than the four known ones, a field or a form with errors around it.
- The drag finds its parts by `data-switch-track` and `data-switch-thumb`.
- A `Label` inside of Content is drawn as a `span`: Content is the `label` already. `Description` and `FieldError` stand beside Content.
- `label` and `description` count only without `children`.
- Used by `CellSwitch`: its Content keeps `data-slot=switch-content`.

## Tests

- `libs/ui/tests/toggles{,.server}.test.tsx`, types `toggles.types.tsx`; Chromium `libs/ui/tests-components/toggles.test.ts`; pages: ui-docs `switch-*`.
