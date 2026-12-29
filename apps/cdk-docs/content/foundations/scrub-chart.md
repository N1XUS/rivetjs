---
title: Scrub chart
description: "Reads the points of a chart with a finger, two fingers, a mouse or keys."
template: guide
status: experimental
related: [foundations/gestures, foundations/ruler-slider, foundations/text-transition]
---

`attachScrubChart` reads points from a drawing of your own. For a finished line chart, use [`ScrubChart`](https://ui.rivetjs.severyn.pro/components/scrub-chart/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<div data-scrub-chart>
  <div data-scrub-plot class="plot" dir="ltr">
    <svg data-scrub-line class="line" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M0 80 L50 20 L100 60" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" />
    </svg>
    <div data-scrub-range class="window">
      <div class="window"><div class="window"></div></div>
    </div>
    <div data-scrub-mark="from" class="mark"><span data-scrub-dot class="dot"></span></div>
    <div data-scrub-mark="to" class="mark"><span data-scrub-dot class="dot"></span></div>
    <input type="range" data-scrub-input min="0" max="2" value="2" aria-label="Price" />
  </div>
</div>
```

```css
.plot {
  position: relative;
  height: 200px;
  /* Up and down still scrolls the page. */
  touch-action: pan-y;
}
.line {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.window {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.mark {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 0;
  opacity: 0;
}
[data-reading] [data-scrub-mark="to"],
[data-reading="range"] [data-scrub-mark="from"] {
  opacity: 1;
}
.dot {
  position: absolute;
  top: 0;
  left: 0;
  width: 12px;
  height: 12px;
  margin: -6px;
  border-radius: 50%;
  background: currentColor;
}
/* The part being read stands out, because the rest steps back. */
[data-reading] .plot > .line {
  opacity: 0.3;
}
```

Only the plot has to be there. There can be more marks of one kind: words that go with the finger are another `data-scrub-mark="to"`. A press on a button or a link in the plot stays with it.

The svg is stretched to the box, `non-scaling-stroke` keeps the width of the line. While someone reads, a copy of the drawing is put into the inner window, and the two windows are moved so that only the part being read shows.

## Attach

```tsx check
import { attachScrubChart, type ScrubChartController } from "@rivetjs/cdk/scrub-chart";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

const PRICES = [112, 130, 118];
const points = [
  { x: 0, y: 0.8 },
  { x: 0.5, y: 0.2 },
  { x: 1, y: 0.6 },
];

export function Chart(props: { children: Content; onRead: (index: number | undefined) => void }) {
  const root = ref<HTMLDivElement>();
  let chart: ScrubChartController | undefined;
  const attach = () =>
    (chart ??= attachScrubChart(root()!, {
      points,
      valueText: ({ index }) => `$${PRICES[index]}`,
      onScrub: (reading) => props.onRead(reading?.index),
    }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => chart?.destroy());
  return (
    <div
      ref={root}
      data-scrub-chart=""
      onPointerDown={(event) => attach().press(event)}
      onPointerMove={(event) => attach().hover(event)}
      onKeyDown={(event) => attach().key(event)}
      onInput={(event) => attach().input(event)}
      onFocusOut={() => attach().blur()}
    >
      {props.children}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option               | Default | Behavior                                                                                            |
| -------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| `points`             | -       | Where the points are in the box, in the order of x. `0, 0` is top left, `1, 1` bottom right.        |
| `valueText(reading)` | -       | What a screen reader hears. `reading` is `{ index, from? }`; `from` is there when two are compared. |
| `onScrub(reading)`   | -       | Once per point, `null` at the end.                                                                  |
| `isSilent`           | `false` | No ticks in the hand.                                                                               |

Options are read when they are needed, so getters stay live.

## Controller

| Member                                                                 | Behavior                                                   |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `reading`                                                              | What is being read, or `null`.                             |
| `refresh()`                                                            | The points changed. Ends a reading and corrects the input. |
| `press(event)`, `hover(event)`, `key(event)`, `input(event)`, `blur()` | For the handlers above.                                    |
| `destroy()`                                                            | Removes listeners and styles.                              |

## State

| Attribute      | Behavior                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| `data-reading` | `point` or `range`.                                                                                       |
| `data-gliding` | The points are far apart. A short transition on the transforms of windows, marks and dots looks good now. |

## Who gets the touch

- Sideways: the chart reads.
- Up or down: the page scrolls, and the chart does nothing.
- A finger that rests for 150 ms, or a second finger: the chart reads, and the page stays still.

## Accessibility

- The range input has one step per point. Arrow keys, Page keys, Home and End read, with Shift they compare, Escape ends.
- Put the value into `valueText`: nothing else tells it to a screen reader.
