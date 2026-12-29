---
title: ScrubChart
description: "A line chart to read with a finger: drag for one point, two fingers to compare two."
template: reference
status: experimental
related: [components/line-chart, components/area-chart, components/animated-number, components/segment]
---

Use it for one line that people look at on a phone: a price, a pulse, steps. The value is above the line and not under the finger. For several lines, axes and a legend, use [LineChart](/components/line-chart/). The behaviour alone, for a drawing of your own: [`@rivetjs/cdk/scrub-chart`](site:cdk/foundations/scrub-chart/).

## Usage

```tsx
import { ScrubChart } from "@rivetjs/ui/scrub-chart";
```

::example{id=scrub-chart-basic}

## Anatomy

```tsx
<ScrubChart aria-label="Price this week" data={data}>
  <ScrubChart.Readout>
    <ScrubChart.Value />
    <ScrubChart.Details>
      <ScrubChart.Change />
      <ScrubChart.Label />
    </ScrubChart.Details>
  </ScrubChart.Readout>
  <ScrubChart.Plot>
    <ScrubChart.Point index={3} />
    <ScrubChart.Tip />
  </ScrubChart.Plot>
</ScrubChart>
```

Without children `Readout` and `Plot` are drawn. `Point` and `Tip` are there only when you write them. A point of `data`:

| Field   | Type     | Description               |
| ------- | -------- | ------------------------- |
| `label` | `string` | What it stands for: a day |
| `value` | `number` | The height of the line    |

Every point has the same distance to the next one. Fill gaps in your data before you hand it over.

## Examples

### One scale

::example{id=scrub-chart-scale}

The box ends at the lowest and the highest value of the data. With `min` and `max` it ends where you say.

### Edge to Edge

::example{id=scrub-chart-edge}

`--scrub-chart-ground` lets the area run on below the box.

### Languages

::example{id=scrub-chart-languages}

### Custom Point

::example{id=scrub-chart-custom-point}

`ScrubChart.Point` stands on the line and moves with it when the data changes. `ScrubChart.Tip` goes with the finger.

### Custom Layout

::example{id=scrub-chart-custom-layout}

### Price

::example{id=scrub-chart-price}

`showReadout={false}` leaves the numbers to you. `onScrub` says which point is being read, and `null` when the finger is gone. Change `data` to show another range.

### Steps

::example{id=scrub-chart-steps}

With few points the mark glides from one to the next. `curve="linear"` draws straight lines, and `min={0}` starts the box at zero, which is honest for amounts.

## Customization

### Tailwind CSS

::example{id=scrub-chart-custom-styles}

### Global CSS

```css
@layer components {
  .scrub-chart {
    --scrub-chart-height: 160px;
    --scrub-chart-surface: var(--background);
  }

  .scrub-chart__value {
    @apply text-2xl;
  }
}
```

The variables are set on the root, so give them to `.scrub-chart` itself, not to a parent.

## Decisions

- Sideways reads, up and down scrolls the page. A finger that rests for a moment reads too.
- One finger shows the way from the first point to the one being read, and the change since then. Two fingers show the part between them.
- When the finger is gone, the chart shows the whole range again.
- A press on a button or a link in the plot is theirs and reads nothing.
- `ScrubChart.Tip` stands above the box, so that no finger covers it, and stays between its sides.
- `isSilent` turns off the ticks in the hand, which only a phone has.

## Styling Reference

### CSS Classes

- `.scrub-chart` - The root. Colours: `--default`, `--accent`, `--success`, `--danger`.
- `.scrub-chart__readout`, `.scrub-chart__value`, `.scrub-chart__change`, `.scrub-chart__label` - The text above the line.
- `.scrub-chart__plot` - The box of the line.
- `.scrub-chart__stroke`, `.scrub-chart__area` - The line and the wash below it.
- `.scrub-chart__mark`, `.scrub-chart__dot` - Hairline and dot.
- `.scrub-chart__point`, `.scrub-chart__pin`, `.scrub-chart__tip` - Something on the line, our dot in it, the words above the finger.

### CSS Variables

- `--scrub-chart-height` - Height of the box, 200 px.
- `--scrub-chart-color` - Line, area and dots.
- `--scrub-chart-dot` - Size of the dot, 12 px.
- `--scrub-chart-ground` - With `isEdgeToEdge`: how far the area runs on below the box, for example under a card. 0 px.
- `--scrub-chart-surface` - The ground the chart stands on. The ring around a dot has this colour.

### Data Attributes

- `[data-reading="point" | "range"]` - While someone reads.
- `[data-edge]` - With `isEdgeToEdge`.
- `[data-gliding]` - The marks go from point to point.
- `[data-direction="up" | "down" | "none"]` - On the change.
- `[data-slot]`: `scrub-chart`, `scrub-chart-readout`, `scrub-chart-value`, `scrub-chart-change`, `scrub-chart-label`, `scrub-chart-plot`, `scrub-chart-point`, `scrub-chart-tip`, `scrub-chart-input`.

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
| `children`     | `Content`                                        | the parts   | The layout                                                |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element.

| Part                 | `children`                                                                     | Default                 |
| -------------------- | ------------------------------------------------------------------------------ | ----------------------- |
| `ScrubChart.Readout` | `Content`, or a function of the state below                                    | `Value` and `Details`   |
| `ScrubChart.Value`   | `Content`                                                                      | The value               |
| `ScrubChart.Details` | `Content`                                                                      | `Change` and `Label`    |
| `ScrubChart.Change`  | `Content`. `icon` is `Content` or a function of the state, `null` for none     | An arrow and the change |
| `ScrubChart.Label`   | `Content`                                                                      | The label               |
| `ScrubChart.Plot`    | `Content` on top of the line                                                   | -                       |
| `ScrubChart.Point`   | `Content`, its middle on the point. It needs `index`. Buttons keep their press | A dot                   |
| `ScrubChart.Tip`     | `Content`, or a function of the state                                          | The label               |

### useScrubChart

For a component of yours inside. A function child gets the same. While nobody reads, it is about the whole line.

| State                            | Type                      | Description                               |
| -------------------------------- | ------------------------- | ----------------------------------------- |
| `reading()`                      | `ScrubReading \| null`    | As in `onScrub`                           |
| `value()`, `change()`, `label()` | `string`                  | As they are written                       |
| `direction()`                    | `-1 \| 0 \| 1`            | Of the change                             |
| `from()`, `to()`                 | `ScrubPoint \| undefined` | Both ends, for numbers and dates of yours |

## Accessibility

- The chart is a slider with one step per point. A screen reader says the label and the value of each point.
- Arrow keys, Page keys, Home and End go through the points. With Shift they compare: both points and the change are announced.
- Escape, or leaving the chart, ends the reading.
- The direction of the change is an arrow and a sign, not a colour.
- Our readout is hidden from a screen reader, because the slider says the same. One with your children is not hidden.
- The line runs from left to right in every language, like a time axis.

## Related Components

- [LineChart](/components/line-chart/): Axes and several lines.
- [Kpi](/components/kpi/): A number with a small line that is only looked at.
- [AnimatedNumber](/components/animated-number/): A large value that rolls to the point.
- [Segment](/components/segment/): Week, month, year.
- [TrendChip](/components/trend-chip/): The change, in colour.
