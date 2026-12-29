# libs/cdk/undo-bar

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/undo-bar`: `attachUndoBar(root, options)` → `{ state, remove, undo, commit, dismiss, destroy }`. Base = `../gestures` (`springValue`, `glide`, focus). ui = `@rivetjs/ui/undo-bar`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File        | What                                                    |
| ----------- | ------------------------------------------------------- |
| `types.ts`  | states, options, controller                             |
| `attach.ts` | the states: fold, take back, commit, fail. Start here   |
| `clock.ts`  | the time that is left, what holds it, the ring          |
| `shape.ts`  | the surface between row and bar                         |
| `fades.ts`  | row and bar fade into each other                        |
| `focus.ts`  | focus into the bar, back to the row, on to the next row |
| `parts.ts`  | finds the parts, the list item and the other rows       |

## Markup

```
[data-undo-bar]                 the row; gets data-state="idle|pending|gone|failed", data-timeless (no clock)
  [data-undo-skin]              its surface, cut to the shape of the bar
  [data-undo-content]           the row as it was
    [data-undo-trigger]         gets the focus back
  [data-undo-pill]              the bar: as wide as its content, in the middle
    [data-undo-ring]            optional SVG shape whose line runs back with the time
    [data-undo-button]          gets the focus of the row; without it the first control of the bar
  [data-undo-error]             optional, of the app; CSS shows it
  [data-undo-status]            optional: role="status"
```

- What CSS has to do for each state: `idle` / `failed` = row, pill `visibility: hidden`; `pending` = root as high as the pill, content absolute + `visibility: hidden` at its own height, pill visible; `gone` = `display: none`. Skin absolute behind both. The controller sets the state at once and animates over it.

## Invariants

- `onCommit` exactly once per deletion that was not taken back: clock at 0 and the bar has left, `pagehide`, or `destroy()` while it waits (`isOwed`). Never after Undo.
- Turns around at any moment: skin = one spring (360 / 30, back 320 / 28), content / pill fades start from the opacity they have.
- `glide` with `{ list }`: what follows the list (footer, card edge) moves along; without it the last row slides under the footer. It moves the siblings of the list item (`li`, `[role=listitem]`, `[role=row]` around a row that is its only child).
- Clock holds: mouse moved over the pill (`pointermove`: a mouse that only rests where the bar came up holds nothing), keyboard focus in it, hidden tab. Focus moved by a pointer press does not hold (`usesPointer`, asked in `remove()`: on the first press of a page `focusin` comes too early to know).
- The ring is paused, not cancelled, while the bar leaves: it would jump to full.
- `ResizeObserver` on the pill while `pending`: only the size of the bar is read again (the root has the height of the bar then); on its way the spring takes the new size, at rest the clip is written again.
- Ring and button are looked up at every use, the app may exchange them. `[data-undo-content]` or `[data-undo-pill]` missing = an error with the name.
- Focus after Undo: `[data-undo-trigger]` → what had it in the content at `remove()` → first control of the content.
- `errorMessage` may be a function of the reason. A `[data-undo-error]` of the app is shown by CSS; the module writes only the status.
- Bar at rest = `calc(50% - …)` clip, so it stays in the middle when the page gets wider.

## Tests

- `../tests/undo-bar.browser.test.tsx`, `../tests/undo-bar-interrupted.browser.test.tsx`; ui `libs/ui/tests/undo-bar{,.server}.test.tsx`; cold first press: ui-docs examples `undo-bar-*`.
