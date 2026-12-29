# libs/ui/src/components/morph-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

A button that becomes its own progress, then a tick, then a card. Motion = `@rivetjs/cdk/morph-button`; here: markup, words, what is announced, the promise of a press. Spec `docs/design/specs/2026-12-24-morph-button-design.md`.

## Files

| File                                  | What                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `root.tsx`                            | props, root element, its two events, live region                       |
| `button-state.ts`                     | status (ours or the app's), press, click, failure, start of the motion |
| `work.ts`                             | the promise of a press by number, the step after the tick              |
| `look.ts`                             | what it is made of, decided once: bar or word, picture, whose icons    |
| `shape.tsx`                           | the surface: hidden words for the width, the word, retry icon, card    |
| `progress.tsx`, `loader.tsx`          | parts of the look `bar`; of the look `word`                            |
| `reason.tsx`, `idle.tsx`              | why it failed; the real button with icon and label                     |
| `card.tsx`                            | `MorphButton.Item`, `MorphButton.Close`                                |
| `context.ts`, `labels.ts`, `index.ts` | `useMorphButton`; words and amounts; exports only                      |
| `controller-options.ts`               | props → options of the cdk, getters keep live props live               |

## Invariants

- One shape, two looks. `bar`: a picture or a known progress, closes to a circle with the tick. `word`: neither, the word changes and the line of the loader draws the tick.
- Every status is CSS on `data-status`, so the server prints any of them complete. After the first change the cdk owns `data-status`, the word in `__words`, the amount and the line of the loader; the server renders them from the first value.
- An icon of the app in place of the check: the loader only waits (`data-morph-loader="wait"`), `data-done` on the root says it.
- `error` is words, for the eye and the ear; `renderError` draws something else in their place.
- Reason of a failure = one binding, not a condition: a resumed page wrote the first words into the comment that marks an empty branch.
- The button is the cdk Button: of two quick taps on two buttons Safari sends the first one no `click`, cdk press sends it itself.
- Every press has its number; `change("idle")` and a new press drop the answer of an earlier one.

## Tests

- `libs/ui/tests/morph-button{,.server}.test.tsx`; motion: `libs/cdk/tests/morph-button.browser.test.tsx`; pages: ui-docs `morph-button-*`.
