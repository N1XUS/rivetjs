---
title: Promo code
description: "A promo code in one pill: typed, checked once, accepted or refused, with the amounts that follow."
template: guide
status: experimental
related: [foundations/money, foundations/text-transition]
---

`attachPromoCode` runs a promo code field in your own markup. For a styled one, use [`PromoCode`](https://ui.rivetjs.severyn.pro/components/promo-code/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute before each action. Any of them may be missing, stand in another order or come later. Text is written only into `[data-promo-note]`, `[data-promo-text]`, `[data-promo-name]`, `[data-promo-off]` and `[data-promo-status]`; leave the attribute out where you draw the text yourself.

```html
<div data-promo-code data-state="idle">
  <label data-promo-pill>
    <span data-promo-skin></span>
    <input data-promo-input aria-label="Add a promo code" aria-describedby="note" />
    <span data-promo-text></span>
    <span data-promo-end>
      <button type="button" data-promo-apply inert>Apply</button>
      <button type="button" data-promo-remove inert>Remove</button>
    </span>
  </label>
  <p data-promo-note id="note"></p>
  <dl>
    <div data-promo-discount hidden>
      <dt data-promo-name></dt>
      <dd data-promo-off></dd>
    </div>
  </dl>
  <p role="status" data-promo-status></p>
</div>
```

The controller sets `data-state` on the root: `idle`, `editing`, `checking` or `accepted`. How wide the pill is in each of them is CSS, and it plays the way from one width to the next. It cuts `[data-promo-skin]` for that, so the surface needs an element of its own. `data-note` says which reason stands under the field: `refused`, `waiting` or `failed`.

`--promo-code-end` on `[data-promo-pill]` is the width of the button that is on show at its end, measured with every change of the state. Use it as the padding of the field and of the accepted code.

The text field lies over the words of the closed pill. Make it transparent there, and one tap opens the keyboard of a phone.

An accepted code is text. The field gets `hidden`, so there is no caret, no ring and no stop for the Tab key, and a form still gets its value. `[data-promo-text]` gets the code: give it the font, the padding and the place of the field, show it in the state `accepted`, and no letter moves. Focus that was in the field goes to the button that removes the code.

## Attach

```tsx check
import { attachPromoCode, type PromoAnswer, type PromoCodeController } from "@rivetjs/cdk/promo-code";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Code(props: { children: Content; check: (code: string) => Promise<PromoAnswer> }) {
  const root = ref<HTMLDivElement>();
  let promo: PromoCodeController | undefined;
  const wake = (event: Event) => {
    promo ??= attachPromoCode(root()!, {
      onApply: (code) => props.check(code),
      checkingText: "Checking the code",
      acceptedText: (code) => `${code} accepted`,
      removedText: "Code removed",
      failedText: () => "No connection. Try again.",
      removeFailedText: () => "Could not remove it. Try again.",
    });
    promo.handle(event);
  };
  onCleanup(() => promo?.destroy());
  return (
    <div ref={root} data-promo-code="" data-state="idle" onFocusIn={wake} onInput={wake} onKeyDown={wake} onClick={wake}>
      {props.children}
    </div>
  );
}
```

## Answers

- `{ status: "accepted", amount?, label? }`: `amount` is what it takes off, in the smallest unit.
- `{ status: "refused", reason }`: it will not work.
- `{ status: "waiting", reason }`: it works as soon as something else is there.
- A rejected promise is no answer. The code stays and can be asked about again.

## Options

| Option                                         | Default  | Behavior                                                                                     |
| ---------------------------------------------- | -------- | -------------------------------------------------------------------------------------------- |
| `onApply(code)`                                | -        | Returns an answer or a promise of one. Called once for each try, never while one is open.    |
| `onRemove(code)`                               | -        | The code was taken away. When its promise is rejected, the code comes back.                  |
| `onAnswer(code, answer)`                       | -        | What is known about the code changed here. `null` when typing made it worthless.             |
| `onStateChange(state)`                         | -        | With every state.                                                                            |
| `answer`                                       | -        | What the app says now, for an `onApply` that returns nothing.                                |
| `normalize(text)`                              | capitals | Makes a code of what is typed or pasted.                                                     |
| `formatAmount(amount)`                         | -        | The amount of the discount row.                                                              |
| `decimal`                                      | `"."`    | Decimal sign of the amounts, so digits keep their places.                                    |
| `checkingText`, `removedText`                  | -        | For the status.                                                                              |
| `acceptedText(code, amount)`                   | -        | The same, `amount` is formatted.                                                             |
| `failedText(error)`, `removeFailedText(error)` | -        | Under the field when no answer came.                                                         |
| `onNote(kind, reason)`                         | -        | Why the code does not work: `"refused"`, `"waiting"`, `"failed"`, or `null` when it is gone. |
| `isDisabled`                                   | `false`  | Nobody can open it, ask or remove. `show` still works.                                       |
| `isListening`                                  | `true`   | `false`: you hand every event of the pill to `handle`, after your own handlers.              |
| `isSilent`                                     | `false`  | No ticks in the hand.                                                                        |

## Controller

| Member                       | Behavior                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| `state`                      | `"idle"`, `"editing"`, `"checking"` or `"accepted"`.                                                      |
| `handle(event)`              | An event that came before this was attached.                                                              |
| `open()`                     | Opens the pill and moves the focus into it.                                                               |
| `apply()`, `remove()`        | What the two buttons do.                                                                                  |
| `apply(code)`                | Asks about this code from any state. An accepted one gives way to it, and comes back when no answer came. |
| `show(code, answer)`         | The app says something about a code by itself. Ignored while a question is open.                          |
| `line(element, text, value)` | An amount that follows from the code. All of one moment change from top to bottom, after the answer.      |
| `destroy()`                  | Removes listeners and styles. An answer that comes later is not listened to.                              |

An event whose default was prevented is ignored, so a handler of yours on a part can say no to a click or a key.

## Accessibility

- Enter asks and does not send a form around it. Escape closes an open field.
- Only a refused code sets `aria-invalid`.
- After Enter the focus is on the button that removes the code. Its ring shows for the keyboard only.
- Removed with the keyboard, the focus goes back to the field, which stays closed.
- With reduced motion the pill has its new width at once.
