# libs/cdk/selection-actions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/selection-actions`: a sentence or selected text, and a bar for it. Styled: `libs/ui/src/components/selection-actions`. Docs: `apps/cdk-docs/content/foundations/selection-actions.md`.

- Never writes into the text: custom highlight `rv-picked` (shared by all instances of a page), sentences from `Intl.Segmenter` per block, `lang` of the text.
- A picked sentence is kept by its number: when the app changes the words, the same sentence is picked again after `[data-text-stage]` (running text swap) is gone.
- `[data-selection-bar]` is placed against the root (`position: relative` needed); inert while closed.
- A press on a link or control, a drag, a double click pick nothing.

Tests: `libs/cdk/tests/selection-actions.browser.test.tsx`.
