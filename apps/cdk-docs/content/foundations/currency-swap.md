---
title: Currency swap
description: "Two amounts that follow each other, sides that change places with a spring, and a rate that is held for a while."
template: guide
status: experimental
related: [foundations/money, foundations/gestures, foundations/text-transition]
---

`attachCurrencySwap` runs two amounts of your own markup. For a styled one, use [`CurrencySwap`](https://ui.rivetjs.severyn.pro/components/currency-swap/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute, and all are optional. What is paid stands first. With `data-currency-face` on `[data-currency-coin]` the coin turns over, and what is on it is yours.

```html
<div data-currency-swap>
  <div data-currency-sides class="sides">
    <div data-currency-side="EUR" class="side">
      <span data-currency-coin class="coin">€</span>
      <span data-currency-code>EUR</span>
      <span data-currency-figure class="figure">
        <span data-currency-text class="text">250.00</span>
        <input data-currency-field class="field" inputmode="decimal" value="250" aria-label="You pay, Euro" />
      </span>
    </div>
    <button type="button" data-currency-turn class="turn">Swap</button>
    <div data-currency-side="USD" class="side">
      <span data-currency-coin class="coin">$</span>
      <span data-currency-code>USD</span>
      <span data-currency-figure class="figure">
        <span data-currency-text class="text">271.50</span>
        <input data-currency-field class="field" inputmode="decimal" value="271.50" aria-label="You get, US dollar" />
      </span>
    </div>
  </div>
  <p>1 <span data-currency-unit="from">EUR</span> = <span data-currency-rate>1.0860</span> <span data-currency-unit="to">USD</span></p>
  <button type="button" data-currency-pick="USD" aria-pressed="true">USD</button>
  <button type="button" data-currency-pick="GBP" aria-pressed="false">GBP</button>
</div>
```

```css
/* Two equal rows: a side travels its own height and the gap. */
.sides {
  position: relative;
  display: grid;
  grid-auto-rows: 1fr;
  row-gap: 8px;
}
.side[data-over="front"] {
  position: relative;
  z-index: 1;
}
.turn {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 2;
  translate: -50% -50%;
}
.figure {
  position: relative;
  font-variant-numeric: tabular-nums;
  font-kerning: none;
}
.text {
  position: absolute;
  right: 0;
}
/* The number is seen, the field is typed in. */
.field {
  color: transparent;
  text-align: right;
}
.field:focus {
  color: inherit;
}
.figure:has(:focus) .text {
  visibility: hidden;
}
```

## Attach

```tsx check
import { attachCurrencySwap, type CurrencySwapController } from "@rivetjs/cdk/currency-swap";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Exchange(props: { children: Content; rate: (from: string, to: string) => number }) {
  const root = ref<HTMLDivElement>();
  let swap: CurrencySwapController | undefined;
  const attach = () => (swap ??= attachCurrencySwap(root()!, { rate: (from, to) => props.rate(from, to) }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => swap?.destroy());
  return (
    <div
      ref={root}
      data-currency-swap=""
      onClick={(event) => attach().press(event)}
      onInput={(event) => attach().edit(event)}
      onFocusIn={(event) => attach().edit(event)}
      onFocusOut={(event) => attach().edit(event)}
    >
      {props.children}
    </div>
  );
}
```

## Options

| Option                                  | Default | Behavior                                                                                            |
| --------------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| `rate(from, to)`                        | -       | How much of `to` one `from` is. Asked again with every change.                                      |
| `trend(from, to)`                       | -       | Values for `svg[data-currency-line]`, which has a `path` and a `circle`.                            |
| `fieldLabel(currency, role)`            | -       | The `aria-label` of a field; `role` is `"pay"` or `"get"`.                                          |
| `value`                                 | -       | The first `{ from, to, amount }`. Without it the fields are read.                                   |
| `onFace(side, currency)`                | -       | A coin with `data-currency-face` stands on its edge: change your picture now.                       |
| `onView({ value, received, isTurned })` | -       | Something else is shown, whoever changed it. `isTurned`: the side that stood first is received now. |
| `onChange(value, received)`             | -       | `value` is `{ from, to, amount }`. Both amounts are in the smallest unit of their currency.         |
| `locale`, `maxLength`                   | `9`     | Language of the numbers; digits before the decimal sign.                                            |
| `isDisabled`, `isSilent`                | `false` | Nothing can be changed; no ticks in the hand.                                                       |

## Controller

| Member                        | Behavior                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `value`, `received`           | What there is now.                                                                                                           |
| `press(event)`, `edit(event)` | For the handlers above.                                                                                                      |
| `swap()`                      | Turns the two around. Half way, they come back from where they are.                                                          |
| `pick(currency, role)`        | Another currency to receive, or to pay with `"pay"`. The other side keeps its amount; its own currency turns the two around. |
| `setAmount(amount, role)`     | Like typing it, `"pay"` if nothing is said.                                                                                  |
| `show(value)`                 | Shows another value without a report. When only the places differ, the sides change places.                                  |
| `refresh()`                   | The rate or the language changed.                                                                                            |
| `destroy()`                   | Stops everything and removes its styles.                                                                                     |

At rest there is no transform on a side: the page itself gets the new order, and what stands between the sides stays there. A field that has focus stays where it is, and the order follows with the next swap.

## A rate that is held

`attachRateHold(element, options, ring)` counts down, asks for a new rate and starts again. It counts only while the element is on screen and the tab is open, and it knows afterwards how late it is.

| Option                        | Behavior                                                         |
| ----------------------------- | ---------------------------------------------------------------- |
| `seconds`                     | How long a rate is held.                                         |
| `onExpire()`                  | Get a new rate. The count starts again when the promise is done. |
| `onTick(left)`                | Every second.                                                    |
| `onStateChange(state, error)` | `"held"`, `"loading"` or `"failed"`.                             |

`ring` is an SVG `circle` whose line gets shorter with the time. The controller has `left`, `state`, `restart()` for a rate that came by another way, `renew()` to try again, and `destroy()`.

## On the server

`formatRate(rate, locale)` writes the rate, `trendPoints(values, width, height)` and `trendPath(points)` the line. The browser uses the same functions, so nothing changes when it takes over.
