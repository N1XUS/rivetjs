# libs/ui/src/components/run-notice

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/run-notice`: why an answer broke off, in one line below its text, with one button that goes on. Rivet-authored. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Markup

| Part   | Element                                                                                                                      |
| ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| root   | `div[role=status][data-slot=run-notice]`, `data-open`, `data-reason`, `tabindex=-1`; the fold inside is `inert` while closed |
| Mark   | `RunMark[data-slot=run-notice-mark]`                                                                                         |
| Text   | `span[data-slot=run-notice-text]`                                                                                            |
| Action | `span` (folds away with `data-gone`) > ui `Button[data-slot=run-notice-action]`                                              |

## Invariants

- `reason` comes from the app. Without one the line is folded away and keeps its last words while it goes, so it can always stand below an answer. Another reason changes the words in the same line.
- What the button does is the work of the app: ask the model to go on from the last word, connect again, take another model.
- The button folds away under the focus, so the focus goes to the root when the line closes.
- For `restored` the button keeps its last words while it fades.

## Tests

- `libs/ui/tests/work{,.server}.test.tsx`; pages: ui-docs `run-notice-*`.
