# libs/ui/src/components/number-stepper

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/number-stepper`: a small number between minus and plus, on `@rivetjs/cdk/number-field`. Motion: `docs/design/specs/2026-12-24-numbers-design.md`.

## Files

| File                 | What                                                                              |
| -------------------- | --------------------------------------------------------------------------------- |
| `number-stepper.tsx` | root; passes on the parts that `climate-dial` and `watering-zones` take from here |
| `group.tsx`          | the pill, collapsed to its plus button when `isCollapsible`                       |
| `value.tsx`          | the input and the display above it                                                |
| `buttons.tsx`        | minus (with a bin) and plus                                                       |
| `moving-text.ts`     | writes the display: digits roll, words come in as a whole, or at once             |
| `texts.ts`           | the text of a value, the longest texts of a range                                 |
| `editing.ts`         | which events start and end an edit of the text (`data-editing`)                   |
| `hold-motion.ts`     | a held button: rhythm, the number above the finger, the nudge at an end           |
| `lowest.ts`          | `isLowest`, `isLast`: a collapsible stepper at and just above zero                |
| `keep-focus.ts`      | focus moves to plus before minus is hidden                                        |
| `context.ts`         | size and switches for the parts, classes per size                                 |

## Markup

- `[data-slot=number-stepper]` (`data-animated`, `data-counting` while a held button counts) > `number-stepper-group` (`data-collapsible`, `data-collapsed`, `data-last`) > `number-stepper-decrement-button`, `number-stepper-value`, `number-stepper-increment-button`.
- `number-stepper-value` (`data-empty`, `data-editing`) > `number-stepper-input`, `number-stepper-display` (`aria-hidden`), and `number-stepper-sizer` when values have words (`valueLabel`): it keeps the pill as wide as the longest text.

## Invariants

- The input is transparent. The display shows the committed value, also while the input has the focus: a press of a button focuses it. Only `data-editing` shows the input.
- The text of the display is bound once (`first`). `moving-text.ts` writes every later one, so a resumed page moves on from what the server printed.
- What was typed is not rolled in (`endEdit` marks the change that follows Enter or blur).
- `isAnimated` and `isCollapsible` are read once, `size` and `class` are live.
- The root makes the field inside the provider (`content()`): JSX makes its elements at once.
- Parts keep their places in a collapsed stepper; only transforms move.

## Tests

- `libs/ui/tests/number-stepper{,.server}.test.tsx`; Chromium: typing, keys and focus in `libs/ui/tests-components/pro-forms.test.ts`; pages: ui-docs `number-stepper-*`.
