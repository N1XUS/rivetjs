---
title: Price ticker
description: "A list of live prices. Only digits that changed move, and rows overtake each other."
template: guide
status: experimental
related: [foundations/text-transition, foundations/effects, foundations/gestures]
---

`attachPriceTicker` runs a list of your own markup. For a styled one, use [`PriceTicker`](https://ui.rivetjs.severyn.pro/components/price-ticker/) from `@rivetjs/ui`.

## Markup

```html
<ul data-price-ticker class="list">
  <li data-price-row="fern" class="row">
    Fern
    <span data-price-line
      ><svg viewBox="0 0 96 44" width="96" height="44"><path fill="none" stroke="currentColor" /></svg
    ></span>
    <span data-price-value class="value">48.12</span> <span data-price-change>+1.8%</span>
  </li>
</ul>
```

```css
/* Every row has the same height: it is placed by transform, in parts of itself. */
.list {
  position: relative;
  height: 80px;
  --price-ticker-up: green;
  --price-ticker-down: firebrick;
}
.row {
  position: absolute;
  inset: 0 0 auto;
  height: 80px;
}
.value {
  display: inline-block;
  font-variant-numeric: tabular-nums;
}
```

Any part of a row may be missing, come later or be drawn anew: it gets what the row shows with the next `refresh()`. Write nothing yourself into `[data-price-value]` and `[data-price-change]`.

## Attach

```tsx check
import { attachPriceTicker, type PriceTickerController, type TickerPrice } from "@rivetjs/cdk/price-ticker";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Prices(props: { items: readonly TickerPrice[]; children: Content }) {
  const root = ref<HTMLDivElement>();
  let controller: PriceTickerController | undefined;
  const attach = () =>
    (controller ??= attachPriceTicker(root()!, {
      get items() {
        return props.items;
      },
      sort: "move",
      format: (price) => price.toFixed(2),
      formatChange: (share) => `${(share * 100).toFixed(1)}%`,
    }));
  // Live data: it starts when it can be seen.
  clientEffect(
    () => {
      void props.items;
      attach().refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => controller?.destroy());
  return (
    <div ref={root} data-price-ticker="">
      {props.children}
    </div>
  );
}
```

## Options

Options can be getters, they are read when they are needed.

| Option                         | Default   | Behavior                                                                                |
| ------------------------------ | --------- | --------------------------------------------------------------------------------------- |
| `items`                        | -         | `{ id, name, price, open }`.                                                            |
| `history(id)`                  | -         | Prices from before, oldest first.                                                       |
| `sort`                         | `"given"` | Also `"name"` and `"move"`. With `"move"` a row leaves 180 ms after its number changed. |
| `isPaused`                     | `false`   | Nothing is written.                                                                     |
| `every`                        | `1000`    | Milliseconds between two points of the small line.                                      |
| `format(price, id)`, `decimal` | `"."`     | A price as text, and its decimal sign.                                                  |
| `formatChange(share)`          | -         | `0.018` is 1.8 %.                                                                       |
| `onPrices(ids)`                | -         | These rows have other prices now. Once per frame at most, for what you draw yourself.   |
| `onOrder(ids)`                 | -         | Rows stand in another order and have stopped moving. Reorder the page now, or leave it. |

## Controller

| Member      | Behavior                                                                                            |
| ----------- | --------------------------------------------------------------------------------------------------- |
| `order`     | Ids from top to bottom.                                                                             |
| `refresh()` | Other prices. Costs nothing until the next frame, and nothing at all off screen or in a hidden tab. |
| `destroy()` | Stops everything.                                                                                   |

## On the server

`sortPrices(items, sort)` gives the order, `moveOf(item)` the change, and `priceLine(prices)` the path of the small line and the height of its end.
