---
title: Delivery picker
description: "Delivery days on columns as high as they are dear, a finger that slides along them, and a price that follows the bag."
template: guide
status: experimental
related: [foundations/money, foundations/gestures, foundations/order-tracker]
---

`attachDeliveryPicker` runs a delivery picker in your own markup, and `deliveryView` works out what it shows. For a styled one, use [`DeliveryPicker`](https://ui.rivetjs.severyn.pro/components/delivery-picker/) from `@rivetjs/ui`.

## What it shows

```tsx check
import { deliveryView, resolveDelivery, type DeliveryPlan, type DeliveryWords } from "@rivetjs/cdk/delivery-picker";

const words: DeliveryWords = {
  included: "Included",
  full: "Full",
  free: "Free",
  freeDay: "Free",
  day: (date, price) => `${date}, ${price ?? "no delivery"}`,
  summary: (date, option) => (option ? `${date}, ${option}` : date),
  goalLeft: (amount) => `${amount} to free delivery`,
  goalReached: "Delivery is on us",
};
const plan: DeliveryPlan = {
  ways: [{ id: "door", label: "To the door", days: [{ date: "2026-12-29", price: 290 }] }],
  currency: "EUR",
  goal: 12000,
  spent: 10800,
};
export const view = deliveryView(plan, resolveDelivery(plan.ways), words);
// view.days[0].price: "2.90", view.goal: "€12.00 to free delivery"
```

Render your markup from the view. The controller calls the same function after every change and writes only what is different.

- `resolveDelivery(ways, value?)`: the value, with everything that cannot be had replaced by the first that can. `null` when nothing is delivered at all.
- `deliveryPrice({ ways, goal, spent }, value)`: what a choice costs.
- `isDeliveryOpen(way, date)`, `deliveryDates(ways)`, `deliveryOption(way, date, wish)`: the rules behind it.
- `optionColumns(count)`: how many options stand side by side. The ring counts in the same columns.

## Markup

The parts are found by attribute. Days have the same width and no gap.

```html
<div data-delivery-picker style="--delivery-day: 0; --delivery-days: 1">
  <div data-delivery-goal>
    <p data-delivery-goal-text></p>
    <div data-delivery-goal-bar></div>
  </div>
  <div role="radiogroup" aria-label="Day" data-delivery-days>
    <label data-delivery-day>
      <input type="radio" name="date" value="2026-12-29" checked />
      <span data-delivery-old-column><s data-delivery-old></s></span>
      <span data-delivery-column><span data-delivery-price>2.90</span></span>
      <span data-delivery-weekday>Tue</span>
      <span data-delivery-number>29</span>
    </label>
    <span aria-hidden="true" class="clip">
      <span data-delivery-circle>
        <span class="window"
          ><span data-delivery-lit><span>29</span></span></span
        >
      </span>
    </span>
  </div>
  <div role="radiogroup" aria-label="Time" data-delivery-options>
    <label data-delivery-option>
      <input type="radio" name="option" value="noon" checked />
      <span data-delivery-name>12 to 17</span>
      <span data-delivery-detail>Included</span>
    </label>
    <span aria-hidden="true" data-delivery-mark></span>
  </div>
  <span data-delivery-summary></span>
  <span data-delivery-cost></span>
  <p role="status" data-delivery-status></p>
</div>
```

At rest every place is CSS, worked out from variables the controller writes. In between it moves the elements itself.

- `--delivery-day` on the root: the chosen day. `[data-delivery-circle]` is as wide as all days, has the round window (`overflow: clip`) in its middle and goes to the chosen day. `[data-delivery-lit]` in the window holds all dates as they look when chosen, is as wide as all days too, and goes the same way back, so the dates stand still.
- `--delivery-option-column`, `--delivery-option-row` on the root: the place of `[data-delivery-mark]`.
- `--share`, `--old-share` on a column: 0 to 1. A column is as high as the well and pushed down by the rest.
- `--share` on the bar of the goal.
- `--delivery-circle`, `--delivery-gap` are yours: the radius of the circle and the gap between options. `--delivery-side` is `-1` where the days run from right to left.

Give the days `touch-action: pan-y`. With `data-scrolls` on them the list scrolls instead, and only a mouse pulls it.

## Attach

```tsx check
import { attachDeliveryPicker, type DeliveryPickerController, type DeliveryPlan, type DeliveryWords } from "@rivetjs/cdk/delivery-picker";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Delivery(props: { children: Content; plan: DeliveryPlan; words: DeliveryWords }) {
  const root = ref<HTMLDivElement>();
  let picker: DeliveryPickerController | undefined;
  const attach = () => (picker ??= attachDeliveryPicker(root()!, { ...props.plan, words: props.words, value: null }));
  onCleanup(() => picker?.destroy());
  return (
    <div
      ref={root}
      data-delivery-picker=""
      onPointerDown={(event) => attach().press(event)}
      onChange={(event) => attach().handle(event)}
      onKeyDown={(event) => attach().handle(event)}
    >
      {props.children}
    </div>
  );
}
```

## Options

| Option                      | Default | Behavior                                                                                                                    |
| --------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ways`                      | -       | The ways, their days, prices and options.                                                                                   |
| `value`                     | -       | The first choice. `null` = the first open day.                                                                              |
| `words`                     | -       | The words of `deliveryView`.                                                                                                |
| `currency`, `locale`        | -       | For prices and dates.                                                                                                       |
| `goal`, `spent`, `isFree`   | -       | Free from an amount on, what counts towards it, or free whatever they say.                                                  |
| `decimal`                   | `"."`   | Decimal sign of the prices, so digits keep their places.                                                                    |
| `onChange(value, price)`    | -       | With every day a finger passes, and when a chosen day or option disappears.                                                 |
| `onChangeEnd(value, price)` | -       | The finger has let go, or something was pressed.                                                                            |
| `onValue(value)`            | -       | The same choice before the words are written, while the options are measured: content of yours is part of their new height. |
| `formatDay(date, part)`     | -       | Another way to write a day, `undefined` for the usual one. `part`: `"weekday"`, `"number"`, `"long"`.                       |
| `isDisabled`                | `false` | Nothing can be chosen.                                                                                                      |
| `isSilent`                  | `false` | No ticks in the hand.                                                                                                       |

Options may be getters. After one of them changes, call `refresh()`.

## Controller

| Member                                                      | Behavior                                            |
| ----------------------------------------------------------- | --------------------------------------------------- |
| `value`, `price`                                            | What is chosen, and what it costs.                  |
| `press(event)`                                              | A `pointerdown` that came before this was attached. |
| `handle(event)`                                             | The same for `change` and `keydown`.                |
| `chooseWay(way)`, `chooseDay(date)`, `chooseOption(option)` | Does nothing for what is closed or taken.           |
| `show(value)`                                               | The app chose. Ignored while a finger slides.       |
| `refresh()`                                                 | Prices, days or the bag changed.                    |
| `cancel()`                                                  | Ends a slide and goes back to where it began.       |
| `destroy()`                                                 | Removes listeners, timers and styles.               |

## Accessibility

- The fields are native radio buttons, so arrow keys, names and forms come with them. Where the days run from right to left, the left arrow goes to the next one on the left.
- The controller writes the date and the price into the `aria-label` of each day.
- The status speaks once a choice has been at rest for a moment.
- With reduced motion everything is in its new place at once.
