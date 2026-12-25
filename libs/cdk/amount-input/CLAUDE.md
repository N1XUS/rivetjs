# libs/cdk/amount-input

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/amount-input`: `attachAmountInput(root, options)` → `{ amount, text, state, press, input, type, take, show, refresh, send, close, destroy }`. Base = `../gestures` (springs), `../money` (text), `rollNumber` of `../text-transition` (`motion: "step"`, `align: "start"`). ui = `@rivetjs/ui/amount-input`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## DOM contract

- Head of `attach.ts`. The controller owns: text of `[data-amount-text]` + `[data-amount-left]`, `field.value` / `readOnly` / `aria-invalid`, `button.disabled` / `aria-disabled` / `tabIndex`, `inert` on pad + note, `done.hidden`, `top` of result + halo, `data-state` / `-closing` / `-over` / `-empty` / `-failed`, `data-hit`. JSX around it must not bind these live.
- `--amount-input-length` = length of the server text; the CSS makes a long default fit by font size; the controller sets it to 0 and scales instead.
- Offsets go up the `offsetParent` chain to the root (`topOf`): a positioned wrapper around the buttons is normal.

## Invariants

- A key counts on `pointerup` within 12 px (mouse 24), each pointer on its own; the `click` after it is swallowed for 800 ms by key; a `click` without a press counts (keyboard, screen reader, cold page where `pointerup` never came).
- `onSend` is called in the event itself (payment sheets need the user gesture); waits at least 600 ms.
- After success: mark, amount and words are one group in the middle between the top of the number's space and the last button.
- Result closes by itself after 700 + `closeAfter` ms; held by a mouse that moved > 5 px, `:focus-visible`, hidden tab; never with reduced motion.
- The button becomes a circle by two frames (`[data-amount-cut]`, `overflow: hidden`) pushed into one another and the body pushed back: transforms only. No `clip-path`, no `delay` anywhere (`waitFirst`): Safari holds both back while the page is busy.
- "Done" fades out as it is, with its fill (`leaveDone`), under the button that comes back; `data-closing` keeps the mark whole meanwhile.
- `take()` reports, `show()` does not.

## Tests

- `../tests/amount-input.browser.test.tsx`; ui `libs/ui/tests/amount-input.server.test.tsx`; cold first press on a production page: ui-docs examples `amount-input-*`.
