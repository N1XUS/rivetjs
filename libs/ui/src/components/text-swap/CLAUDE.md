# libs/ui/src/components/text-swap

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/text-swap`: a short text that changes with a transition. Motion = `swapText` of `@rivetjs/cdk/text-transition`.

## Markup

| Part | Element                                                                              |
| ---- | ------------------------------------------------------------------------------------ |
| root | `span.swap-text[data-slot=text-swap]`, `data-empty="true"` when there is no text now |

## Invariants

- `swapText` owns the text node after the first render, so the node is bound to `first` only. Bind the live text there and both write it.
- `first` is a signal, so it is in the record of the server: a resumed page starts from what the server printed.
- `data-empty` reads the live text. That read wakes this part of a resumed page when the text changes; nothing runs before.

## Tests

- `libs/ui/tests/text-swap{,.server}.test.tsx`; pages: ui-docs `text-swap-*`.
