# libs/ui/src/components/light-pad

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/light-pad`: the light of a lamp under one finger: a white tone, a color, or a gradient of three. No pointer code of its own: `color-area` (field), `color-swatch-picker` (ready lights), `cell-slider` (brightness), `segment` (kinds). Plain data and conversions = `@rivetjs/cdk/light-tone`. Spec `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

| File             | What                                                                |
| ---------------- | ------------------------------------------------------------------- |
| `root.tsx`       | `LightPad`: props, the state the parts share. Start here            |
| `light-state.ts` | which light is on: `value` / `asked` / own, and how it changes      |
| `field.tsx`      | the colors and dots under the finger                                |
| `field-spots.ts` | light → place on the field, place → light, catching of ready whites |
| `light-name.ts`  | "Warm white", "2850 K", "Pale blue"                                 |
| `header.tsx`     | Header, Title, Label                                                |
| `status.tsx`     | Status, RetryButton, the line for screen readers                    |
| `modes.tsx`      | Modes, Mode                                                         |
| `presets.tsx`    | Presets, Preset, the key of a ready light                           |
| `brightness.tsx` | Brightness                                                          |
| `context.ts`     | what the root shares; `useLightPad`                                 |
| `labels.ts`      | words                                                               |

## Markup

```
div[role=group]                data-kind, data-face (ok, asked, unanswered), data-changed (kind changed once); gets --light-pad-tone-1..3
  Header > Title > Label, Status > StatusLine, RetryButton
  span[role=status]            in Title; at the end of the root when the app wrote the parts
  Modes > Mode                 Segment
  div.light-pad__frame         hears first whether a key or a finger comes
    Field                      ColorArea; gets --light-pad-whites
      whites, hues, line, 3 thumbs (veil inside each)
  Presets > Preset             ColorSwatchPicker, one row per kind
  Brightness                   CellSlider, only for a light with `brightness`
```

## Invariants

- Never talks to a lamp: `value` = what is true, `asked` = asked and not true yet, `isUnanswered` = nothing came back (`@rivetjs/cdk/device`).
- A white tone travels as a hue of the area (warm 0, cool 360), a color with its hue turned by `HUE_START`: red lies in the middle of the field.
- One dot for a light with one color: all three stand on one spot, `soloIndex` 1.
- Color picked for a lamp that is off → last brightness comes back.
- Presets: items keyed by a hash of name + tone (`keyOf`), mapped, not `<For>` (a resumed ListBox loses a `<For>` of one or two rows). `value={chosen}` = the function, the picker reads a plain color once.
- `kind` is a `computed`: rows and rails of a kind stay while the finger moves.

## Tests

- `libs/ui/tests/{light-pad-parts,home-set}{,.server}.test.tsx`; production pages: ui-docs examples `light-pad-*`, `showcase-home`.
