# libs/ui/src/components/streaming-text

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/streaming-text`: text that arrives in bursts and is written letter by letter, whatever the size of the chunks. Rivet-authored.

## Files

| File                 | What                                                                           |
| -------------------- | ------------------------------------------------------------------------------ |
| `streaming-text.tsx` | `StreamingText`: props and pacing (`followText` of `@rivetjs/cdk/chat`)        |
| `text-run.tsx`       | the letters and the line behind them, shared with `../markdown/`, not exported |

## Markup

| Part  | Element                                                                                       |
| ----- | --------------------------------------------------------------------------------------------- |
| root  | `span[data-slot=streaming-text]`, `data-revealing` while letters wait                         |
| text  | `span[data-slot=streaming-text-run]`, one `span` per letter, `data-new` on those that fade in |
| caret | `span[aria-hidden][data-slot=streaming-text-caret]`                                           |

## Invariants

- The pace belongs to whoever uses `StreamingTextRun`. Keep it internal to this package.
- Whether a letter fades in is decided once, when it appears, and remembered by its place in the text. A resumed page runs the bindings of its rows again as the list grows: reading the state of the caller there would fade old letters in again.
- `data-revealing` reads the text too, so that a write to it wakes the pacing on a resumed page.

## Tests

- `libs/ui/tests/streaming-text{,.server}.test.tsx`; Chromium `libs/ui/tests-components/streaming-text.test.ts`; pages: ui-docs `streaming-text-*`.
