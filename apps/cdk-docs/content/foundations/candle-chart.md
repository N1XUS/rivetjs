---
title: Candle chart
description: "Candles on one canvas: they join, come apart, pan, zoom and are read. Live prices are drawn once per frame."
template: guide
status: experimental
related: [foundations/effects, foundations/gestures, foundations/scrub-chart]
---

`attachCandleChart` runs a canvas of your own markup. For a styled one, use [`CandleChart`](https://ui.rivetjs.severyn.pro/components/candle-chart/) from `@rivetjs/ui`.

## Markup

```html
<div data-candle-chart>
  <b data-candle-price>98.20</b> <span data-candle-note>Coffee</span>
  <div data-candle-plot class="plot">
    <canvas data-candle-canvas class="canvas"></canvas>
    <i data-candle-color="ink" style="color: black"></i>
    <i data-candle-color="muted" style="color: dimgray"></i>
    <i data-candle-color="line" style="color: lightgray"></i>
    <i data-candle-color="up" style="color: green"></i>
    <i data-candle-color="down" style="color: firebrick"></i>
    <i data-candle-color="accent" style="color: royalblue"></i>
    <i data-candle-color="surface" style="color: white"></i>
    <input type="range" data-candle-input min="0" aria-label="Prices, candle by candle" />
  </div>
</div>
```

```css
.plot {
  position: relative;
  height: 340px;
  touch-action: pan-y;
}
.canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
[data-candle-price] {
  display: inline-block;
}
```

## Attach

```tsx check
import { attachCandleChart, type Candle, type CandleChartController } from "@rivetjs/cdk/candle-chart";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Prices(props: { data: readonly Candle[]; last?: Candle; children: Content }) {
  const root = ref<HTMLDivElement>();
  let controller: CandleChartController | undefined;
  const attach = () =>
    (controller ??= attachCandleChart(root()!, {
      get data() {
        return props.data;
      },
      get last() {
        return props.last;
      },
      format: (price) => price.toFixed(2),
      formatAxis: (price) => price.toFixed(1),
      formatTime: (time) => new Date(time).toISOString().slice(11, 16),
      note: (candle) => (candle ? `Close ${candle.close.toFixed(2)}` : "Coffee"),
      describe: (candle) => `Close ${candle.close.toFixed(2)}`,
    }));
  // Live data: it starts when it can be seen.
  clientEffect(
    () => {
      void [props.data, props.last];
      attach().refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => controller?.destroy());
  return (
    <div ref={root} data-candle-chart="" onInput={() => attach().input()} onKeyDown={(event) => attach().key(event)}>
      {props.children}
    </div>
  );
}
```

## Options

Options can be getters, they are read when they are needed.

| Option                                              | Default   | Behavior                                                                                  |
| --------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------- |
| `data`                                              | -         | The past, oldest first. Another array starts again.                                       |
| `last`                                              | -         | The candle of this moment. The same `time` replaces the last one, a later one follows it. |
| `step`                                              | first two | Milliseconds of one candle.                                                               |
| `size`                                              | `1`       | How many neighbours are joined.                                                           |
| `isLine`                                            | `false`   | A line through the closing prices.                                                        |
| `format`, `formatPrice`, `decimal`                  | `"."`     | The price above, the price in a tag, and the decimal sign.                                |
| `formatAxis(price, step)`, `formatTime(time, step)` | -         | The labels, with the distance to the next one.                                            |
| `note(candle)`, `describe(candle)`                  | -         | The words above, and one candle for a screen reader.                                      |
| `onRead(candle)`                                    | -         | `null` when nothing is read.                                                              |
| `onAway(isAway)`                                    | -         | The newest candle went off to the right, or is back.                                      |
| `isSilent`                                          | `false`   | No ticks in the hand.                                                                     |

## Marks

An element in the plot with `data-candle-mark` and `data-price`, `data-time` or both stays at that price and that candle: its `transform` is written with every frame, and it is `hidden` while out of sight. Give it `position: absolute` and `left: 0; top: 0`. Call `refresh()` when one is new or has another place. A press on a button in the plot belongs to the button.

## Controller

| Member                 | Behavior                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `reading`, `visible()` | The candle that is read, and the ones on screen.                                                                |
| `press`, `hover`       | The plot listens itself. For an event that came before.                                                         |
| `key`, `input`, `blur` | For the range input.                                                                                            |
| `zoom(by)`, `now()`    | Closer or further away; back to the newest candle.                                                              |
| `refresh()`            | New prices, another size. Costs nothing until the next frame, and nothing at all off screen or in a hidden tab. |
| `destroy()`            | Stops everything.                                                                                               |

## On the server

`stillCandles(candles, { size, step, height })` gives the paths of the newest candles. Their `x` is negative and counts from the right edge of the plot, so one picture fits any width. The root has `data-drawn` when the canvas has taken over.
