# libs/cdk/undo-bar

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/undo-bar`: `attachUndoBar(root, options)` → `{ state, remove, undo, commit, destroy }`. Base = `../gestures` (`springValue`, `glide`, focus). ui = `@rivetjs/ui/undo-bar`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-undo-bar data-state]` > `[data-undo-skin]`, `[data-undo-content]` ⊃ `[data-undo-trigger]`, `[data-undo-pill]` ⊃ `[data-undo-ring]` (an SVG shape) + `[data-undo-button]`, `[data-undo-status]`.
- What CSS has to do for each state: `idle` / `failed` = row, pill `visibility: hidden`; `pending` = root as high as the pill, content absolute + `visibility: hidden` at its own height, pill visible; `gone` = `display: none`. Skin absolute behind both. The controller sets the state at once and animates over it.
- `data-timeless` = no clock (`duration: Infinity`).

## Invariants

- `onCommit` exactly once per deletion that was not taken back: clock at 0 and the bar has left, `pagehide`, or `destroy()` while it waits (`isOwed`). Never after Undo.
- Turns around at any moment: skin = one spring (360 / 30, back 320 / 28), content / pill fades start from the opacity they have.
- `glide` with `{ list }`: what follows the list (footer, card edge) moves along; without it the last row slides under the footer. It moves the siblings of the list item (`li`, `[role=listitem]`, `[role=row]` around a row that is its only child).
- Clock holds: mouse over the pill, keyboard focus in it, hidden tab. Focus moved by a pointer press does not hold (`usesPointer`, asked in `remove()`: on the first press of a page `focusin` comes too early to know).
- The ring is paused, not cancelled, while the bar leaves: it would jump to full.
- Bar at rest = `calc(50% - …)` clip, so it stays in the middle when the page gets wider.

## Tests

- `../tests/undo-bar.browser.test.tsx`; ui `libs/ui/tests/undo-bar.server.test.tsx`; cold first press: ui-docs examples `undo-bar-*`.
