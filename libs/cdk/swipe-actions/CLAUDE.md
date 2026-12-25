# libs/cdk/swipe-actions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/swipe-actions`: `attachSwipeActions(row, options)` → `{ side, open, close, act, focus, key, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/swipe-actions`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-swipe-actions]` > `[data-swipe-side=start|end]` > `[data-swipe-action]` > `[data-swipe-action-label]` (68 px box at the inner edge of its action); `[data-swipe-content]` on top, opaque.
- State on the row: `data-open="start|end"`, `data-swiping` (from the first move until closed: `will-change` belongs here), `data-armed` (past the mark), `--swipe-progress` with `onProgress`.
- Resting CSS: actions fill the row, moved out by 100 % to their side; row `overflow: clip` (a `hidden` row scrolls to a focused action), `touch-action: pan-y`.

## Invariants

- Slot = min(68 px, 20 % of the row). Mark of the long swipe = min(max(50 %, opened + 44), 76 %), 28 px slack back.
- Edge action = first of start, last of end. A long swipe calls its `click()`: one way an action runs.
- One open row per page; outside press, Escape, tap on the open row, focus leaving close it.
- `act(…, { isDismissing })`: row out → items after it slide up by transform → `run` → animations are cancelled in the mutation that removes the item (no jump). Item still there after 400 ms → the row comes back. Item = the `li` / `listitem` / `row` around the row when the row is its only child.
- Focus after a dismissal goes to the row that took the place.

## Tests

- `../tests/swipe-actions.browser.test.tsx`; ui `libs/ui/tests/swipe-actions.server.test.tsx`; cold first swipe on a production page: ui-docs examples `swipe-actions-*`.
