# libs/ui/src/components/color-swatch-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/color-swatch-picker`: a list of colours to choose one from, on `@rivetjs/cdk/color-swatch-picker`.

## Markup

| Part      | Element                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------- |
| root      | cdk `ColorSwatchPicker` (`role=listbox`), `data-slot=color-swatch-picker`                                 |
| Item      | cdk `ColorSwatchPickerItem`, `data-slot=color-swatch-picker-item`, its colour as `--color-swatch-current` |
| Swatch    | cdk `ColorSwatch`, `data-slot=color-swatch-picker-swatch`                                                 |
| Indicator | `span[aria-hidden][data-slot=color-swatch-picker-indicator]`, `data-light-color` on a bright colour       |

## Invariants

- Colours reach the cdk as text (`../../utils/color-value.ts`). A Signal in `value` is written as text too.
- `layout` changes only the look. The keys always go through a grid.
- Used by the presets of `LightPad`.

## Tests

- `libs/ui/tests/color-swatch-picker.test.tsx`, `color.server.test.tsx`, types `color.types.tsx`; pages: ui-docs `color-swatch-picker-*`.
