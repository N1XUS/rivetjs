---
title: ScrubChart
description: "A line chart to read with a finger: drag for one point, two fingers to compare two."
template: reference
status: experimental
related: [components/line-chart, components/area-chart, components/animated-number, components/segment]
---

Use it for one line that people look at on a phone: a price, a pulse, steps. The value is above the line and not under the finger. For several lines, axes and a legend, use [LineChart](/components/line-chart/).

## Usage

::example{id=scrub-chart-basic}

## Anatomy

```tsx
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

const DATA = [
  { label: "Mon", value: 112 },
  { label: "Tue", value: 118 },
  { label: "Wed", value: 109 },
];

export default () => <ScrubChart aria-label="Price this week" data={DATA} formatValue={(value) => `$${value}`} />;
```

Every point has the same distance to the next one. Fill gaps in your data before you hand it over.

## Examples

### Price

::example{id=scrub-chart-price}

`showReadout={false}` leaves the numbers to you. `onScrub` says which point is being read, and `null` when the finger is gone. Change `data` to show another range.

### Steps

::example{id=scrub-chart-steps}

With few points the mark glides from one to the next. `curve="linear"` draws straight lines, and `min={0}` starts the box at zero, which is honest for amounts.

## Decisions

- Sideways reads, up and down scrolls the page. A finger that rests for a moment reads too.
- One finger shows the way from the first point to the one being read, and the change since then. Two fingers show the part between them.
- When the finger is gone, the chart shows the whole range again.
- The box ends at the lowest and the highest value. Set `min` and `max` when charts stand next to each other.

## With other components

- [AnimatedNumber](/components/animated-number/): A large value that rolls to the point.
- [Segment](/components/segment/): Week, month, year.
- [TrendChip](/components/trend-chip/): The change.

## Styling Reference

### CSS Classes

- `.scrub-chart` - The root. Colours: `--default`, `--accent`, `--success`, `--danger`.
- `.scrub-chart__readout`, `.scrub-chart__value`, `.scrub-chart__change`, `.scrub-chart__label` - The text above the line.
- `.scrub-chart__plot` - The box of the line.
- `.scrub-chart__stroke`, `.scrub-chart__area` - The line and the wash below it.
- `.scrub-chart__mark`, `.scrub-chart__dot` - Hairline and dot.

### CSS Variables

- `--scrub-chart-height` - Height of the box, 200 px.
- `--scrub-chart-color` - Line, area and dots.
- `--scrub-chart-ground` - With `isEdgeToEdge`: how far the area runs on below the box, for example under a card. 0 px.
- `--scrub-chart-surface` - The ground the chart stands on. The ring around a dot has this colour.

### Data Attributes

- `[data-reading="point" | "range"]` - While someone reads.
- `[data-edge]` - With `isEdgeToEdge`.
- `[data-gliding]` - The marks go from point to point.
- `[data-slot]`: `scrub-chart`, `scrub-chart-readout`, `scrub-chart-value`, `scrub-chart-change`, `scrub-chart-label`, `scrub-chart-plot`, `scrub-chart-input`.

## API Reference

See the [full module API](/api/rivetjs/ui/scrub-chart/) for every named export and prop type.

| Prop           | Type                                             | Default     | Description                                               |
| -------------- | ------------------------------------------------ | ----------- | --------------------------------------------------------- |
| `data`         | `readonly { label: string; value: number }[]`    | -           | The points, in order                                      |
| `formatValue`  | `(value: number) => string`                      | -           | By default the number in the language of the page         |
| `formatLabel`  | `(label: string) => string`                      | -           | By default the label itself                               |
| `formatChange` | `(value: number, from: number) => string`        | -           | By default in percent, with a sign                        |
| `onScrub`      | `(reading: ScrubReading \| null) => void`        | -           | `{ index, from? }`. `from` is there when two are compared |
| `showReadout`  | `boolean`                                        | `true`      | Value, change and label above the line                    |
| `min`, `max`   | `number`                                         | of the data | The ends of the box                                       |
| `curve`        | `"smooth" \| "linear"`                           | `"smooth"`  | A smooth line never goes past a value                     |
| `color`        | `"default" \| "accent" \| "success" \| "danger"` | `"accent"`  | Line, area and dots                                       |
| `isEdgeToEdge` | `boolean`                                        | `false`     | Line and area run to both edges of the box, dots stay in  |
| `isSilent`     | `boolean`                                        | `false`     | No ticks in the hand                                      |
| `children`     | `Content`                                        | -           | Between the readout and the line                          |

The other props go to the root `div`. For your own drawing, use [`attachScrubChart`](https://cdk.rivetjs.severyn.pro/foundations/scrub-chart/).

## Accessibility

- The chart is a slider with one step per point. A screen reader says the label and the value of each point.
- Arrow keys, Page keys, Home and End go through the points. With Shift they compare: both points and the change are announced.
- Escape, or leaving the chart, ends the reading.
- The direction of the change is an arrow and a sign, not a colour.
- The line runs from left to right in every language, like a time axis.

## Related Components

- [LineChart](/components/line-chart/): Axes and several lines.
- [Kpi](/components/kpi/): A number with a small line that is only looked at.
