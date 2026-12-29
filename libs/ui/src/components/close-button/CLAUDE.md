# libs/ui/src/components/close-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/close-button`: the small button with a cross, on `@rivetjs/cdk/button`.

## Markup

| Part | Element                                                                             |
| ---- | ----------------------------------------------------------------------------------- |
| root | cdk `Button`, or a plain `<button>`; `data-slot=close-button`, `aria-label="Close"` |
| icon | `svg[data-slot=close-button-icon]`, unless there are children                       |

## Invariants

- `@rivet-native`: a button with nothing to react to is a plain `<button>`. What that asks for: `../button/CLAUDE.md`. The helpers are a copy of those in `../button/button.tsx`; a change there belongs here too.
- `close-button.css` writes each state twice, by `data-*` and by `:active`, `:hover`, `:focus-visible`.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/close-button{,.server}.test.tsx`, types `link-button-close-button.types.tsx`; pages: ui-docs `close-button-*`.
