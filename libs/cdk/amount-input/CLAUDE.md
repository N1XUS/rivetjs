# libs/cdk/amount-input

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/amount-input`: `attachAmountInput(root, options)` → `{ amount, text, state, press, input, type, take, show, refresh, send, close, destroy }`. Base = `../gestures` (springs), `../money` (text), `rollNumber` of `../text-transition` (`motion: "step"`, `align: "start"`). ui = `@rivetjs/ui/amount-input`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File              | What                                                             |
| ----------------- | ---------------------------------------------------------------- |
| `types.ts`        | options, states, controller                                      |
| `attach.ts`       | the states: type, send, succeed, fail, close. Start here         |
| `typed-amount.ts` | what was typed, as a number and against the balance              |
| `number.ts`       | writes number and field, makes a long number fit                 |
| `keypad.ts`       | fingers and clicks on the keypad → keys                          |
| `root-events.ts`  | listeners of the root: keypad, Done, a mouse on the number       |
| `state.ts`        | writes state and checks into the attributes of the parts         |
| `flight.ts`       | button → circle → mark, the number that sinks under it, and back |
| `result.ts`       | words, ring and balance under the sent amount                    |
| `done-button.ts`  | "Done": fills up, closes by itself, is held, fades               |
| `fade-up.ts`      | one element that comes from below                                |
| `width-watch.ts`  | says when the width changed, a phone was turned                  |
| `parts.ts`        | finds the parts by attribute                                     |

ui (`libs/ui/src/components/amount-input`): `root.tsx`, `layout.tsx` (all parts, or those of the app), `value.tsx`, `note.tsx`, `keypad.tsx`, `result.tsx`, `submit.tsx`; `amount-state.ts` (who holds the amount, balance not booked yet), `controller-options.ts`, `context.ts`, `labels.ts`.

## Markup

```
[data-amount-input]                     gets data-state="sending | sent", data-closing, data-over, data-empty, data-failed
  [data-amount-value]                   the space for the number; sinks under the mark
    [data-amount-fit]                   gets smaller when the number does not fit
      [data-amount-text]                the number, one text node
    input[data-amount-field]            the real field over it: name, paste, keys, forms
  [data-amount-note]                    what stands under the number
  [data-amount-pad] > [data-amount-key] "0" to "9", "." and "back"; gets data-hit
  [data-amount-send] > [data-amount-face]
    [data-amount-cut] > [data-amount-cut] > [data-amount-body]
                                        three boxes as big as the button: two rounded with overflow: hidden, the inner one with the
                                        color, and the words
  [data-amount-halo]                    the ring that spreads from the mark
  [data-amount-result] > *              the words under the amount; [data-amount-left] in it gets the balance
  [data-amount-done] > [data-amount-fill] closes the result; the fill shows when it closes by itself
  [data-amount-aside]                   any number: something of the app that cannot be used while the amount is on its way
```

- The controller owns: text of `[data-amount-text]` + `[data-amount-left]`, `field.value` / `readOnly` / `aria-invalid`, `button.disabled` / `aria-disabled` / `tabIndex`, `inert` on pad + note + every `[data-amount-aside]`, `done.hidden`, `top` of result + halo, `data-state` / `-closing` / `-over` / `-empty` / `-failed`, `data-hit`. JSX around it must not bind these live.
- `--amount-input-length` = length of the server text; the CSS makes a long default fit by font size; the controller sets it to 0 and scales instead.
- Any part may be missing, in another order or come later: `parts.x` looks it up at every read; `flight.ts` keeps what moves for one motion only (`readMoving`). Listeners sit on the root. ui: `inert` of a `Result` with content of the app is live JSX (`data-own`), not the controller's.
- Offsets go up the `offsetParent` chain to the root (`topInside`): a positioned wrapper around the buttons is normal.

## Invariants

- A key counts on `pointerup` within 12 px (mouse 24), each pointer on its own; the `click` after it is swallowed for 800 ms by key; a `click` without a press counts (keyboard, screen reader, cold page where `pointerup` never came).
- `onSend` is called in the event itself (payment sheets need the user gesture); waits at least 600 ms.
- `type("00")`: several digits, all or none.
- `onSend` is read at every press (getter), so it may come later.
- After success: mark, amount and words are one group in the middle between the top of the number's space and the last button.
- Result closes by itself after 700 + `closeAfter` ms; held by a mouse that moved > 5 px, `:focus-visible`, hidden tab; never with reduced motion.
- The button becomes a circle by two frames (`[data-amount-cut]`, `overflow: hidden`) pushed into one another and the body pushed back: transforms only. No `clip-path`, no `delay` anywhere (`animateAfter`): Safari holds both back while the page is busy.
- "Done" fades out as it is, with its fill (`fadeOut` of `done-button.ts`), under the button that comes back; `data-closing` keeps the mark whole meanwhile.
- `take()` reports, `show()` does not.

## Tests

- `../tests/amount-input.browser.test.tsx`; ui parts with content of an app `../tests/shop-parts.browser.test.tsx`; `libs/ui/tests/amount-input.server.test.tsx`; cold first press on a production page: ui-docs examples `amount-input-*`.
