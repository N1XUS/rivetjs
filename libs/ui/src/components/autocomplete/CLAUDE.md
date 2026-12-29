# libs/ui/src/components/autocomplete

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/autocomplete`: a field that opens a panel with a search field and a list, on the cdk Select parts and `@rivetjs/cdk/autocomplete`.

## Files

| File               | What                                                                |
| ------------------ | ------------------------------------------------------------------- |
| `autocomplete.tsx` | Root, the parts that appear with `label` or `items`, default filter |
| `field.tsx`        | Trigger, Value, Indicator, ClearButton                              |
| `panel.tsx`        | Popover, Filter, Item                                               |
| `context.ts`       | what root and parts share, classes                                  |

## Markup

| Part        | Element                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| root        | cdk `Select`, `data-slot=autocomplete`                                                           |
| Trigger     | cdk `Group` (`role=group`), `data-slot=autocomplete-trigger`                                     |
| Value       | cdk `SelectValue`, `data-slot=autocomplete-value`                                                |
| Indicator   | cdk `Button` around `span.morph-chevron[data-slot=autocomplete-default-indicator]`, or your icon |
| ClearButton | `button[tabindex=-1][data-slot=autocomplete-clear-button]`, `data-empty` while nothing is chosen |
| Popover     | cdk `Popover`, `data-slot=autocomplete-popover`                                                  |
| Filter      | cdk `Autocomplete`, no element                                                                   |
| Item        | `ListBox.Item` with its check mark                                                               |

## Invariants

- A click anywhere on the trigger opens or closes, except on the clear button: that is asked of the DOM at the click.
- The group hears clicks also while the field is disabled, so the handler checks it.
- The Select draws its children once more only to count the options. The trigger draws nothing then, so its `ref` stays with the real one.
- `--trigger-width` comes from the cdk, which measures `triggerRef`.
- The focus stays in the search field. The arrow keys mark an option through `aria-activedescendant`.
- Short form (`label` or `items`) or own parts is decided once. Parts win over `items`.

## Tests

- `libs/ui/tests/autocomplete{,.server}.test.tsx`, `pickers-virtualized.test.tsx`, `picker-item-live.test.tsx`, types `autocomplete.types.tsx`; pages: ui-docs `autocomplete-*`.
