---
title: Order tracker
description: "An order on its way: the parcel rides between stops, its window gets narrower, and times stay in the zone of the address."
template: guide
status: experimental
related: [foundations/delivery-picker, foundations/text-transition, foundations/scenes]
---

`attachOrderTracker` moves an order from one state to the next in your own markup, and `orderView` works out what a state shows. For a styled one, use [`OrderTracker`](https://ui.rivetjs.severyn.pro/components/order-tracker/) from `@rivetjs/ui`.

## What it shows

```tsx check
import { orderView } from "@rivetjs/cdk/order-tracker";

export const view = orderView({
  steps: [
    { id: "packed", label: "Packed" },
    { id: "sent", label: "Sent" },
    { id: "home", label: "Home" },
  ],
  step: "sent",
  title: "On the way",
  detail: (window) => `Tuesday, ${window}`,
  window: ["2026-12-29T12:35:00+01:00", "2026-12-29T15:55:00+01:00"],
  promised: ["2026-12-29T12:00:00+01:00", "2026-12-29T17:00:00+01:00"],
  notes: [{ time: "2026-12-29T07:10:00+01:00", text: "Left the warehouse" }],
  timeZone: "Europe/Berlin",
  locale: "en-GB",
});
// view.detail: "Tuesday, 12:35–15:55", view.reached: 1, view.parcel: "packed"
```

Render the first view as markup, on the server too. Times are always written in `timeZone`, with plain spaces, so both sides agree.

- `formatWindow(window, { locale, timeZone })`: the window as text. One time for a moment, days for a day or longer.
- `formatMoment(time, { locale, timeZone })`: `Tue 13:10`.
- `windowEnds(window, { locale, timeZone })`: its two ends as text.
- `windowAxis(window, promised, { locale, timeZone })`: where a window stands on its axis, 0 to 1, and the marks under it.

## Markup

```html
<div data-order-tracker data-status="onTime" data-parcel="packed">
  <h2 data-order-title>On the way</h2>
  <p data-order-detail>Tuesday, 12:35–15:55</p>
  <div data-order-road style="--order-place: 0.5">
    <div aria-hidden="true" data-order-tile></div>
    <span aria-hidden="true" data-order-line></span>
    <ol>
      <li data-order-stop data-reached><span data-order-label>Packed</span></li>
      <li data-order-stop data-reached aria-current="step"><span data-order-label>Sent</span></li>
      <li data-order-stop><span data-order-label>Home</span></li>
    </ol>
  </div>
  <div aria-hidden="true" data-order-axis style="--order-from: 0.21; --order-to: 0.65">
    <div data-order-window></div>
    <div data-order-marks><span style="--at: 0.4">14</span></div>
  </div>
  <ul data-order-notes>
    <li data-order-note><time data-order-time>Tue 07:10</time> <span data-order-text>Left the warehouse</span></li>
    <li data-order-note data-none><time data-order-time></time> <span data-order-text></span></li>
  </ul>
  <p role="status" data-order-status></p>
</div>
```

At rest every place is CSS:

- `--order-place` on the road, 0 to 1. Put the tile there with a margin, and scale the line to it from the side the road begins. The line is as long as the way of the tile.
- `--order-from`, `--order-to` on the axis. `[data-order-window]` is as long as the axis and cut to the window with `clip-path: inset()`. `--order-window` is its height, and the shortest it gets.
- `data-parcel` on the root: `open`, `packed` or `delivered`. Closing and opening the parcel is a transition of yours.

There are as many notes as there are rows. An empty one has `data-none`.

Every part may be missing. Words are written only into the element that has the attribute of these words, `data-order-title`, `data-order-detail`, `data-order-label`, `data-order-time` or `data-order-text`: leave the attribute out and the element is yours. `formatTime(time, place)` in the state writes the times your way, for `"window"`, `"note"` or `"axis"`.

## Attach

```tsx check
import { attachOrderTracker, orderView, type OrderState, type OrderTrackerController } from "@rivetjs/cdk/order-tracker";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Order(props: { children: Content; state: () => OrderState }) {
  const root = ref<HTMLDivElement>();
  let tracker: OrderTrackerController | undefined;
  clientEffect(
    () => {
      const view = orderView(props.state());
      const element = untrack(root);
      if (!element) return;
      tracker ??= attachOrderTracker(element);
      tracker.show(view);
    },
    { when: "interaction" },
  );
  onCleanup(() => tracker?.destroy());
  return (
    <div ref={root} data-order-tracker="">
      {props.children}
    </div>
  );
}
```

`attachOrderTracker(element)` reads what the page shows from the markup, so news that came before the code are played too. `show(view)` plays the way to another one, several steps further on or back, also while the last change is still running. `destroy()` removes timers and styles.

For what you draw on your own, pass options:

- `first`: the view the page was rendered from. It stands in for the words that are not in the markup.
- `onReach(reached)`: the parcel has come to another stop. Later than the news.
- `onNotes(notes)`: the rows get other notes. Change yours here: their motion begins a microtask later, with the new heights.

## Accessibility

- The status says the title and the line under it once, a moment after they changed.
- `aria-current="step"` moves with the news, `data-reached` with the parcel.
- With reduced motion everything is in its new place at once.
