---
title: Amount input
description: "A keypad for amounts: keys that count on lift, a number that fits, a balance to check, and a button that waits for the bank."
template: guide
status: experimental
related: [foundations/money, foundations/text-transition, foundations/gestures]
---

`attachAmountInput` runs a keypad, a number and a send button of your own markup. For a styled one, use [`AmountInput`](https://ui.rivetjs.severyn.pro/components/amount-input/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute, in any order and in wrappers of yours. Any of them can be left out, or come later.

```html
<div data-amount-input class="amount">
  <div data-amount-value class="value">
    <span data-amount-fit class="fit"><span data-amount-text class="number">€0</span></span>
    <input data-amount-field class="field" inputmode="none" aria-label="Amount" value="" />
  </div>
  <div data-amount-note><button type="button">Balance €1,240.50</button></div>
  <div data-amount-pad class="pad">
    <button type="button" data-amount-key="1">1</button>
    <button type="button" data-amount-key="2">2</button>
    <button type="button" data-amount-key="back" aria-label="Delete">Delete</button>
  </div>
  <div data-amount-result aria-hidden="true">
    <p>Sent</p>
    <p>Balance <span data-amount-left></span></p>
  </div>
  <div class="actions">
    <button type="button" data-amount-done hidden><span data-amount-fill class="fill"></span>Done</button>
    <button type="button" data-amount-send class="send">
      <span data-amount-face class="face">
        <span data-amount-cut class="cut">
          <span data-amount-cut class="cut paint"><span data-amount-body class="body">Send</span></span>
        </span>
      </span>
    </button>
  </div>
</div>
```

Put `data-amount-aside` on something of yours that cannot be used while the amount is on its way: it gets `inert` like the keypad.

```css
.amount {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 560px;
}
.value {
  position: relative;
  flex: 1;
  display: grid;
  place-items: center;
}
/* The digits on the move and the text at rest need the same width. */
.fit {
  font-size: 64px;
  font-variant-numeric: tabular-nums;
  font-kerning: none;
}
.number {
  display: inline-block;
  white-space: nowrap;
}
.field {
  position: absolute;
  inset: 0;
  opacity: 0;
}
.send {
  position: relative;
  height: 52px;
}
/* Two frames as big as the button: each cuts off one end, and a circle is left. */
.face,
.cut,
.body {
  position: absolute;
  inset: 0;
}
.cut {
  overflow: hidden;
  border-radius: 999px;
}
.paint {
  background: royalblue;
  color: white;
}
.body {
  display: grid;
  place-items: center;
}
```

## Attach

```tsx check
import { attachAmountInput, type AmountInputController } from "@rivetjs/cdk/amount-input";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Amount(props: { children: Content; transfer: (cents: number) => Promise<void> }) {
  const root = ref<HTMLDivElement>();
  let input: AmountInputController | undefined;
  const attach = () => (input ??= attachAmountInput(root()!, { currency: "EUR", balance: 124050, onSend: (cents) => props.transfer(cents) }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => input?.destroy());
  return (
    <div
      ref={root}
      data-amount-input=""
      onPointerDown={(event) => attach().press(event)}
      onClick={(event) => attach().press(event)}
      onInput={() => attach().input()}
    >
      {props.children}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. `press` takes both events: when the page was asleep, only the click may arrive. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                        | Default | Behavior                                                                                 |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `currency`, `locale`          | -       | How the number looks, and how many decimals can be typed.                                |
| `balance`                     | -       | More than that cannot be sent.                                                           |
| `maxLength`                   | `7`     | Digits before the decimal sign.                                                          |
| `onChange(amount, text)`      | -       | With every key. The amount is in the smallest unit, the text is what was typed: `"12."`. |
| `onSend(amount)`              | -       | The button waits for its promise, 600 ms at least.                                       |
| `onStateChange(state, error)` | -       | `"idle"`, `"sending"`, `"sent"`. After a rejected promise the error comes with `"idle"`. |
| `closeAfter`                  | `4200`  | Milliseconds until the result closes by itself; `0` leaves it open.                      |
| `isDisabled`, `isSilent`      | `false` | Nothing can be typed; no ticks in the hand.                                              |

Pass them as getters when they change, and call `refresh()` after it.

## Controller

| Member                    | Behavior                                                             |
| ------------------------- | -------------------------------------------------------------------- |
| `amount`, `text`, `state` | What there is now.                                                   |
| `press(event)`, `input()` | For the handlers above.                                              |
| `type(key)`               | One key: `"0"` to `"9"`, `"."`, `"back"`, or several digits: `"00"`. |
| `take(amount)`            | A whole amount as if it had been typed: a preset, the whole balance. |
| `show(amount)`            | Shows another amount without a report.                               |
| `send()`, `close()`       | Sends the amount; closes the result.                                 |
| `refresh()`               | Currency, language, balance or `isDisabled` changed.                 |
| `destroy()`               | Removes listeners and stops everything.                              |

On the root stand `data-state="sending"` or `"sent"`, `data-empty`, `data-over` and `data-failed`, and `data-closing` while the mark goes back to its place. A pressed key has `data-hit` for a moment, also when it was typed on a keyboard.

## The keypad

- A key counts when the finger lifts. After 12 px of travel, or when the page scrolls, it does not.
- Every finger is followed on its own, so two thumbs can type fast.
- Delete repeats while it is held.

## Accessibility

- Give the field a name, and connect the line under the number with `aria-describedby`. The controller sets `aria-invalid`.
- While it waits and while the result is open, the keypad and the note are `inert`.
- Say the outcome in a live region: `onStateChange` tells you when.
- With reduced motion nothing slides, and the result does not close by itself.
