---
title: Price range
description: "Two handles and two fields over a picture of the prices, with the count of what is in between."
template: guide
status: experimental
related: [foundations/money, foundations/gestures, components/slider]
---

`attachPriceRange` runs a price filter in your own markup. For a styled one, use [`PriceRange`](https://ui.rivetjs.severyn.pro/components/price-range/) from `@rivetjs/ui`.

## The picture

The server draws it with two pure functions. It depends on the products and the form, never on the range.

```tsx check
import { graphPaths, priceShelf } from "@rivetjs/cdk/price-range";

const shelf = priceShelf({ values: [900, 1200, 1800, 5900], min: 0, max: 15000, step: 500 });
// 0 are hills, 1 are bars. The paths fill a box of 1000 x 1000.
const { area, line, solid } = graphPaths(shelf, 0);

export const Picture = () => (
  <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <path data-price-area="" d={area} />
    <path data-price-solid="" d={solid} />
    <path data-price-line="" d={line} />
  </svg>
);
```

`dotPaths(shelf, value)` gives the points of the third form, outside and inside the range: very short lines, to be drawn with round ends and `vector-effect: non-scaling-stroke` in a box of columns by products. `formOf(shelf, form)` says whether dots are possible: a column holds 24 at most.

## Markup

The parts are found by attribute. All are optional. The graph with what is in it has to be there from the start, the others may come later.

```html
<div data-price-range style="--price-from: 0; --price-to: 1">
  <input data-price-field="from" value="0" />
  <input data-price-field="to" value="150+" />
  <button type="button" data-price-clear>Any price</button>
  <div data-price-graph>
    <div data-price-plot>
      <svg data-price-base>…the picture, grey…</svg>
      <svg data-price-lit>…the picture, in colour…</svg>
      <svg data-price-dots>
        <path data-price-out />
        <path data-price-in />
      </svg>
    </div>
    <div data-price-fill></div>
    <div data-price-handle="from"><input type="range" data-price-input min="0" max="15000" step="1" value="0" /></div>
    <div data-price-handle="to"><input type="range" data-price-input min="0" max="15000" step="1" value="15000" /></div>
  </div>
  <button type="button" data-price-show>Show 40 products</button>
  <p role="status" data-price-status></p>
  <input type="hidden" name="from" data-price-value="from" />
  <input type="hidden" name="to" data-price-value="to" />
</div>
```

At rest the controller writes only `--price-from` and `--price-to`, from 0 to 1. Place the handles and cut the two pictures with them in CSS, so the graph can change its width. `handlePlaces(from, to, width)` is the sum it uses while they move: with close prices two handles stand 27 pixels apart. Give the graph `touch-action: pan-y`, `direction: ltr`, and mirror it as a whole for languages from right to left.

## Attach

```tsx check
import { attachPriceRange, type PriceRangeController, type PriceRangeValue } from "@rivetjs/cdk/price-range";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Filter(props: { prices: number[]; children: Content }) {
  const root = ref<HTMLDivElement>();
  const value = signal<PriceRangeValue>([null, null]);
  let range: PriceRangeController | undefined;
  const attach = () =>
    (range ??= attachPriceRange(root()!, {
      values: props.prices,
      min: 0,
      max: 15000,
      step: 500,
      currency: "EUR",
      value: value(),
      showText: (count) => `Show ${count} products`,
      emptyText: "Nothing here",
      valueText: (end, price) => price ?? (end === "from" ? "No lower limit" : "No upper limit"),
      onChange: (next) => value.set(next),
    }));
  onCleanup(() => range?.destroy());
  return (
    <div
      ref={root}
      data-price-range=""
      onPointerDown={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-price-graph]")) attach().press(event);
      }}
      onKeyDown={(event) => attach().handle(event)}
      onInput={(event) => attach().handle(event)}
      onFocusIn={(event) => attach().handle(event)}
      onFocusOut={(event) => attach().handle(event)}
    >
      {props.children}
    </div>
  );
}
```

## Options

| Option                  | Default   | Behavior                                                                             |
| ----------------------- | --------- | ------------------------------------------------------------------------------------ |
| `values` or `counts`    | -         | The price of every product, or how many there are in each part of the scale.         |
| `min`, `max`, `step`    | -         | The scale, in the smallest unit. A dragged price rests on a step, a typed one holds. |
| `value`                 | -         | `[from, to]`, `null` for no limit.                                                   |
| `form`                  | `"hills"` | `"hills"`, `"bars"` or `"dots"`. They turn into each other after `refresh()`.        |
| `count`                 | -         | How many products there are, when your app knows better than the prices.             |
| `currency`, `locale`    | `"USD"`   | How prices are written and read.                                                     |
| `showText(count)`       | -         | For `[data-price-show]` and the status.                                              |
| `emptyText`             | -         | The same without any product.                                                        |
| `openText(max)`         | `"150+"`  | The upper field without a limit.                                                     |
| `valueText(end, price)` | -         | What a screen reader hears on a handle. `price` is `null` for an open end.           |
| `onChange(value)`       | -         | With every step.                                                                     |
| `onChangeEnd(value)`    | -         | Once, when it is known where the handles go.                                         |
| `onCountChange(count)`  | -         | Another number of products in the range.                                             |
| `onHold(ends)`          | -         | `"from"`, `"to"` or `"both"` under a finger, `null` when it lets go.                 |
| `isDisabled`            | `false`   | Nothing can be moved or typed.                                                       |
| `isSilent`              | `false`   | No ticks in the hand.                                                                |

## Controller

| Member           | Behavior                                                                           |
| ---------------- | ---------------------------------------------------------------------------------- |
| `value`, `count` | The range, and how many products are in it.                                        |
| `press(event)`   | A `pointerdown` on the graph that came before this was attached.                   |
| `handle(event)`  | The same for `keydown`, `input`, `focusin` and `focusout`.                         |
| `clear()`        | Opens both ends.                                                                   |
| `nearest()`      | Opens an empty range as far as the nearest product.                                |
| `show(value)`    | Someone else changed the range. Ignored while a finger holds it or somebody types. |
| `refresh()`      | Anything else in the options changed.                                              |
| `cancel()`       | Lets go of the handles, back to where they were.                                   |
| `destroy()`      | Removes listeners and styles.                                                      |

## Accessibility

- The handles are range inputs, so they need a name. Arrows, Page Up, Page Down, Home and End move them. Shift makes an arrow a page key.
- Enter takes a typed price, Escape brings both prices back, Arrow Up and Arrow Down go to the next step.
- With reduced motion the handles jump.
