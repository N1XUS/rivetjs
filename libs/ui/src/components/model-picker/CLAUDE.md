# libs/ui/src/components/model-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/model-picker`: which model answers, how hard it thinks, and what else belongs to that choice. Rivet-authored. Spec: `docs/design/specs/2026-12-26-ai-parts-design.md`.

## Files

| File              | What                                                 |
| ----------------- | ---------------------------------------------------- |
| `root.tsx`        | `ModelPicker`: props, connects the parts. Start here |
| `picker-state.ts` | the choice: model, effort, open                      |
| `context.ts`      | `useModelPicker` and what the parts share            |
| `trigger.tsx`     | Trigger, Name, Level, Flag, Indicator                |
| `panel.tsx`       | Popover, List, Item, Effort, Option                  |
| `row-mark.ts`     | the ground of the chosen row moves to the next one   |
| `labels.ts`       | the words                                            |

## Markup

```
Popover
  [model-picker-trigger]      Name, Level (TextSwap, data-tone), Flag data-shown, Indicator
  [model-picker-popover] > panel [data-effort-ground]
    [model-picker-list]       ListBox > Item: [model-picker-mark], name, description, check
    [model-picker-effort]     EffortSlider
    [model-picker-option]     Switch
```

## Invariants

- Made of our own parts; these files hold the choice and arrange them.
- `selection-mark` stays behind the `import()` in `row-mark.ts`, loaded when the list is drawn.
- The mark notes its place before the choice changes and goes in a microtask, once the rows say who is chosen.
- `model-picker.styles.ts` imports the stylesheet of `effort-slider` first: a slot adds to its classes.
- `models` of an open panel are read once by the ListBox; the button follows them (known, 2026-12-28).

## Tests

- `libs/ui/tests/ai-parts.test.tsx`, `model-picker-parts.test.tsx`; pages: ui-docs examples `model-picker-*`.
