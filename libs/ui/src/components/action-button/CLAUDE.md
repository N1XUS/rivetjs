# libs/ui/src/components/action-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/action-button`: a `Button` that waits for an answer (`status`: idle, pending, done, failed). The circle and the tick are the line of `MorphButton` (`attachLoaderLine` of `@rivetjs/cdk/morph-button`), the word changes with `TextSwap`.

## Markup

```
button[data-slot=action-button]     data-status
  span[aria-hidden]                 the icon of the app, svg[data-loader-line="spin" | "check"]
  span                              TextSwap with the word; every word once more, unseen, for the width
```

## Invariants

- The server draws the first status. Nothing runs before the status changes.
- `pending` and `done` make the button wait: it keeps the focus and cannot be pressed.
- "Done" is announced here, the start and a failure by the cdk `Button`.
- `data-loader-line` of the first render stays a constant: later the controller writes it.

## Tests

- `libs/ui/tests/action-button{,-first,.server}.test.tsx`; pages: ui-docs `modal-invite`, `alert-dialog-delete-row`.
